package response

import (
	"encoding/json"
	"net/http"

	"github.com/aws/aws-lambda-go/events"
)

// Error keeps provider URLs, credentials and response bodies out of public errors.
func Error(status int) (*events.APIGatewayProxyResponse, error) {
	return JSON(status, map[string]string{"error": http.StatusText(status)})
}

func JSON(status int, value interface{}) (*events.APIGatewayProxyResponse, error) {
	body, err := json.Marshal(value)
	if err != nil {
		return nil, err
	}
	return &events.APIGatewayProxyResponse{
		StatusCode: status,
		Headers:    map[string]string{"Content-Type": "application/json"},
		Body:       string(body),
	}, nil
}
