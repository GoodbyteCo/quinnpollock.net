package main

import (
	"encoding/json"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"

	"github.com/Goodbyteco/quinnpollock.net/go-src/internal/response"
	"github.com/aws/aws-lambda-go/events"
	"github.com/aws/aws-lambda-go/lambda"
)

const endpoint = "https://ws.audioscrobbler.com/2.0/"

var client = &http.Client{
	Timeout: 8 * time.Second,
	// The Last.fm GET URL contains the key. Never send it as a redirect Referer.
	CheckRedirect: func(*http.Request, []*http.Request) error {
		return http.ErrUseLastResponse
	},
}

func Handler(_ events.APIGatewayProxyRequest) (*events.APIGatewayProxyResponse, error) {
	apiKey := strings.TrimSpace(os.Getenv("LAST_FM_KEY"))
	if apiKey == "" {
		return response.Error(http.StatusInternalServerError)
	}

	query := url.Values{
		"method":  {"user.getrecenttracks"},
		"user":    {"holopollock"},
		"api_key": {apiKey},
		"format":  {"json"},
		"limit":   {"1"},
	}
	resp, err := client.Get(endpoint + "?" + query.Encode())
	if err != nil {
		return response.Error(http.StatusBadGateway)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return response.Error(http.StatusBadGateway)
	}

	var results RecentTracksReturn
	if err := json.NewDecoder(resp.Body).Decode(&results); err != nil || results.Error != 0 {
		return response.Error(http.StatusBadGateway)
	}
	tracks := results.Results.RecentTracks
	if len(tracks) == 0 || tracks[0].Name == "" || !strings.HasPrefix(tracks[0].Url, "https://") {
		return response.Error(http.StatusBadGateway)
	}
	return response.JSON(http.StatusOK, formatResults(tracks[0]))
}

type Size string

const (
	Small  Size = "small"
	Medium      = "medium"
	Large       = "large"
	XLarge      = "extralarge"
)

type RecentTracksReturn struct {
	Error   int                `json:"error"`
	Results RecentTrackResults `json:"recenttracks"`
}

type RecentTrackResults struct {
	RecentTracks []Track `json:"track"`
}

type Track struct {
	Artist struct {
		Name string `json:"#text"`
	} `json:"artist"`
	Image []lastFMImage `json:"image"`
	Album struct {
		Name string `json:"#text"`
	} `json:"album"`
	Name       string `json:"name"`
	Attributes struct {
		IsPlaying string `json:"nowplaying"`
	} `json:"@attr"`
	Url string `json:"url"`
}

type lastFMImage struct {
	Size Size   `json:"size"`
	Link string `json:"#text"`
}

type RecentTrackResponse struct {
	SongName  string `json:"name"`
	Artist    string `json:"artist"`
	Album     string `json:"album"`
	AlbumArt  string `json:"albumArt"`
	Url       string `json:"url"`
	IsPlaying bool   `json:"isPlaying"`
}

func formatResults(track Track) RecentTrackResponse {
	return RecentTrackResponse{
		SongName:  track.Name,
		Artist:    track.Artist.Name,
		Album:     track.Album.Name,
		AlbumArt:  getAlbumArtOfSizeFromTrack(track, Large),
		Url:       track.Url,
		IsPlaying: track.Attributes.IsPlaying == "true",
	}
}

func getAlbumArtOfSizeFromTrack(track Track, size Size) string {
	for _, albumArt := range track.Image {
		if albumArt.Size == size {
			return albumArt.Link
		}
	}
	return ""
}

func main() {
	lambda.Start(Handler)
}
