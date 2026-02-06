package chat

type InboundMsg struct {
	SenderID   string `json:"senderId,omitempty"`
	Username   string `json:"username,omitempty"`
	Payload    string `json:"payload"`
	Expiration int    `json:"expiration"`
	IsCommand  bool   `json:"isCommand,omitempty"`
}

type OutboundMsg struct {
	ID         string `json:"id"`
	Payload    string `json:"payload"`
	SenderID   string `json:"senderId"`
	Username   string `json:"username"`
	Timestamp  int64  `json:"timestamp"`
	Expiration int    `json:"expiration"`
	IsCommand  bool   `json:"isCommand,omitempty"`
}
