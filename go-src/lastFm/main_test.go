package main

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strings"
	"testing"

	"github.com/aws/aws-lambda-go/events"
)

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(r *http.Request) (*http.Response, error) {
	return f(r)
}

func stubLastFM(t *testing.T, f roundTripFunc) {
	original := client.Transport
	client.Transport = f
	t.Cleanup(func() { client.Transport = original })
}

func TestRecentTrack(t *testing.T) {
	const key = "dummy+key&value"
	t.Setenv("LAST_FM_KEY", key)
	stubLastFM(t, func(req *http.Request) (*http.Response, error) {
		if req.Method != http.MethodGet || req.URL.Scheme != "https" ||
			req.URL.Host != "ws.audioscrobbler.com" || req.URL.Path != "/2.0/" {
			t.Fatal("unexpected Last.fm endpoint")
		}
		q := req.URL.Query()
		if q.Get("api_key") != key || q.Get("method") != "user.getrecenttracks" ||
			q.Get("user") != "holopollock" || q.Get("format") != "json" {
			t.Fatal("unexpected Last.fm query parameters")
		}
		body := `{"recenttracks":{"track":[{
			"name":"Song","artist":{"#text":"Artist"},"album":{"#text":"Album"},
			"streamable":"0","@attr":{"nowplaying":"true"},"url":"https://www.last.fm/music/song",
			"image":[{"size":"small","#text":"small.jpg"},{"size":"large","#text":"large.jpg"}]
		},{"name":"Previous"}]}}`
		return &http.Response{StatusCode: http.StatusOK, Body: io.NopCloser(strings.NewReader(body))}, nil
	})

	resp, err := Handler(events.APIGatewayProxyRequest{})
	if err != nil || resp.StatusCode != http.StatusOK {
		t.Fatalf("unexpected result: %+v, %v", resp, err)
	}
	var got RecentTrackResponse
	if err := json.Unmarshal([]byte(resp.Body), &got); err != nil {
		t.Fatal(err)
	}
	want := RecentTrackResponse{
		SongName: "Song", Artist: "Artist", Album: "Album", AlbumArt: "large.jpg",
		Url: "https://www.last.fm/music/song", IsPlaying: true,
	}
	if got != want {
		t.Fatalf("got %+v, want %+v", got, want)
	}
}

func TestMissingKey(t *testing.T) {
	t.Setenv("LAST_FM_KEY", " ")
	stubLastFM(t, func(*http.Request) (*http.Response, error) {
		t.Fatal("sent a request without a key")
		return nil, nil
	})
	resp, err := Handler(events.APIGatewayProxyRequest{})
	if err != nil || resp.StatusCode != http.StatusInternalServerError {
		t.Fatalf("unexpected result: %+v, %v", resp, err)
	}
}

func TestLastFMFailures(t *testing.T) {
	t.Setenv("LAST_FM_KEY", "dummy-secret")
	for _, tc := range []struct {
		name   string
		status int
		body   string
	}{
		{"transport error", 0, ""},
		{"redirect", 302, ""},
		{"HTTP error", 403, `{"recenttracks":{"track":[{"name":"Song","url":"https://www.last.fm/"}]}}`},
		{"API error", 200, `{"error":10,"message":"Invalid api_key=dummy-secret"}`},
		{"invalid JSON", 200, `{"recenttracks":`},
		{"missing tracks", 200, `{}`},
		{"empty tracks", 200, `{"recenttracks":{"track":[]}}`},
		{"null track", 200, `{"recenttracks":{"track":[null]}}`},
		{"invalid link", 200, `{"recenttracks":{"track":[{"name":"Song","url":"invalid"}]}}`},
	} {
		t.Run(tc.name, func(t *testing.T) {
			stubLastFM(t, func(req *http.Request) (*http.Response, error) {
				if req.URL.Host != "ws.audioscrobbler.com" {
					t.Fatal("followed a redirect")
				}
				if tc.status == 0 {
					return nil, errors.New("connection failed")
				}
				return &http.Response{
					StatusCode: tc.status,
					Header:     http.Header{"Location": {"https://example.org/"}},
					Body:       io.NopCloser(strings.NewReader(tc.body)),
				}, nil
			})
			resp, err := Handler(events.APIGatewayProxyRequest{})
			if err != nil || resp.StatusCode != http.StatusBadGateway || resp.Body != `{"error":"Bad Gateway"}` {
				t.Fatalf("expected a generic gateway error, got %+v, %v", resp, err)
			}
		})
	}
}
