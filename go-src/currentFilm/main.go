package main

import (
	"net/http"
	"strings"
	"time"

	"github.com/Goodbyteco/quinnpollock.net/go-src/internal/response"
	"github.com/aws/aws-lambda-go/events"
	"github.com/aws/aws-lambda-go/lambda"
	"github.com/mmcdole/gofeed"
)

const feedURL = "https://letterboxd.com/holopollock/rss/"

var client = &http.Client{Timeout: 8 * time.Second}

type film struct {
	Title string `json:"title"`
	Link  string `json:"link"`
	Image string `json:"image"`
}

func Handler(_ events.APIGatewayProxyRequest) (*events.APIGatewayProxyResponse, error) {
	parser := gofeed.NewParser()
	parser.Client = client
	feed, err := parser.ParseURL(feedURL)
	if err != nil || feed == nil || len(feed.Items) == 0 {
		return response.Error(http.StatusBadGateway)
	}

	item := feed.Items[0]
	if item == nil || item.Title == "" || !strings.HasPrefix(item.Link, "https://letterboxd.com/") {
		return response.Error(http.StatusBadGateway)
	}
	latest := film{
		Title: item.Title,
		Link:  strings.Replace(item.Link, "holopollock/", "", 1),
	}
	if item.Image != nil {
		latest.Image = strings.Replace(item.Image.URL, "0-600-0-900", "0-150-0-225", 1)
	}
	return response.JSON(http.StatusOK, latest)
}

func main() {
	lambda.Start(Handler)
}
