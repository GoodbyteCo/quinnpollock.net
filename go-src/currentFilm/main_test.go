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

type feedStub struct {
	status int
	body   string
}

func (s feedStub) RoundTrip(*http.Request) (*http.Response, error) {
	if s.status == 0 {
		return nil, errors.New("connection failed")
	}
	return &http.Response{
		StatusCode: s.status,
		Body:       io.NopCloser(strings.NewReader(s.body)),
	}, nil
}

func requestFilm(t *testing.T, stub feedStub) *events.APIGatewayProxyResponse {
	t.Helper()
	original := client.Transport
	client.Transport = stub
	t.Cleanup(func() { client.Transport = original })
	resp, err := Handler(events.APIGatewayProxyRequest{})
	if err != nil {
		t.Fatal(err)
	}
	return resp
}

func TestRecentFilm(t *testing.T) {
	for _, tc := range []struct {
		name, description, image string
	}{
		{"poster", `<p><img src="https://example.org/0-600-0-900.jpg" /></p>`, "https://example.org/0-150-0-225.jpg"},
		{"no poster", "Just a review", ""},
		{"broken image tag", `<img src="`, ""},
	} {
		t.Run(tc.name, func(t *testing.T) {
			body := `<rss version="2.0"><channel><item>
				<title>Film, 2025</title>
				<link>https://letterboxd.com/holopollock/film/example/</link>
				<description><![CDATA[` + tc.description + `]]></description>
				</item><item><title>Previous</title></item></channel></rss>`
			resp := requestFilm(t, feedStub{http.StatusOK, body})
			if resp.StatusCode != http.StatusOK {
				t.Fatalf("unexpected response: %+v", resp)
			}
			var got film
			if err := json.Unmarshal([]byte(resp.Body), &got); err != nil {
				t.Fatal(err)
			}
			want := film{Title: "Film, 2025", Link: "https://letterboxd.com/film/example/", Image: tc.image}
			if got != want {
				t.Fatalf("got %+v, want %+v", got, want)
			}
		})
	}
}

func TestFeedFailures(t *testing.T) {
	for name, stub := range map[string]feedStub{
		"transport error": {},
		"HTTP error":      {503, "private provider details"},
		"invalid feed":    {200, "invalid feed"},
		"empty feed":      {200, `<rss version="2.0"><channel></channel></rss>`},
		"incomplete item": {200, `<rss version="2.0"><channel><item><title>Film</title></item></channel></rss>`},
		"invalid link":    {200, `<rss version="2.0"><channel><item><title>Film</title><link>https://example.org/</link></item></channel></rss>`},
	} {
		t.Run(name, func(t *testing.T) {
			resp := requestFilm(t, stub)
			if resp.StatusCode != http.StatusBadGateway || resp.Body != `{"error":"Bad Gateway"}` {
				t.Fatalf("expected a generic gateway error, got %+v", resp)
			}
		})
	}
}
