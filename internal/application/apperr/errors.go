// Package apperr holds small cross-domain application errors.
package apperr

// ValidationError is a user-facing validation failure (HTTP 400).
type ValidationError struct {
	Message string
}

func (e *ValidationError) Error() string {
	return e.Message
}

// UsernameRequired means a verified Google account is new and still needs a FindFore handle.
type UsernameRequired struct {
	Name  string
	Email string
}

func (e *UsernameRequired) Error() string {
	return "Choose a username"
}
