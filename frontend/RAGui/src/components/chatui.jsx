import React, { useState, useEffect } from 'react';

// IMPORTANT: Replace this with the actual URL where your FastAPI backend is running.
// For local development, it's typically something like "http://localhost:8000"
const RAG_API_ENDPOINT = "http://localhost:8000/ask"; // POST endpoint

function ChatUI() {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false); // To ensure Firebase (if used) is ready

  // Feedback state and handler
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackFile, setFeedbackFile] = useState(null);
  const [feedbackStatus, setFeedbackStatus] = useState("");

  // Placeholder for Firebase setup.
  // If you decide to add Firebase for persistence or authentication,
  // this is where you'd initialize it and get the current user.
  useEffect(() => {
    // For now, we'll just set auth ready.
    setIsAuthReady(true);
  }, []);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (inputMessage.trim() === '') return;

    const userMessage = {
      id: messages.length + 1,
      text: inputMessage,
      sender: 'user',
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages((prevMessages) => [...prevMessages, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      // Make the actual API call to your FastAPI backend
      const response = await fetch(RAG_API_ENDPOINT, {
        method: 'POST', // Changed to POST request
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: userMessage.text
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch answer from RAG model');
      }

      const data = await response.json();
      const ragResponseText = data.answer; // Assuming your FastAPI returns {"query": ..., "answer": ...}

      const botMessage = {
        id: messages.length + 2,
        text: ragResponseText,
        sender: 'rag',
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages((prevMessages) => [...prevMessages, botMessage]);
    } catch (error) {
      console.error('Error sending message to RAG model:', error);
      const errorMessage = {
        id: messages.length + 2,
        text: `Oops! Something went wrong: ${error.message}. Please try again.`,
        sender: 'rag',
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages((prevMessages) => [...prevMessages, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFeedbackFileChange = (e) => {
    setFeedbackFile(e.target.files[0]);
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setFeedbackStatus("");
    let feedbackPayload;
    try {
      feedbackPayload = JSON.parse(feedbackText); // Parse the textarea input as JSON
    } catch (err) {
      setFeedbackStatus("Invalid JSON format. Please check your input.");
      return;
    }
    try {
      const response = await fetch("http://127.0.0.1:8000/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(feedbackPayload),
      });
      if (!response.ok) throw new Error("Failed to submit feedback");
      setFeedbackStatus("Feedback submitted successfully!");
      setFeedbackText("");
      setFeedbackFile(null);
      document.getElementById("feedback-file").value = "";
    } catch (err) {
      setFeedbackStatus("Error submitting feedback. Please try again.");
    }
  };

  return (
    <div className="rag-bg" style={{flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', display: 'flex', minHeight: '100vh', width: '100%'}}>
      <div className="rag-card chat-container" style={{marginBottom: '2rem', width: '100%', maxWidth: '900px', boxSizing: 'border-box'}}>
        {/* Welcome Section */}
        <div className="chat-header">
          <h1 className="rag-title">
            Welcome to My RAG Chat! <span className="rag-wave">👋</span>
          </h1>
          <p className="rag-subtitle">
            Ask me your aptitude questions.
          </p>
        </div>

        {/* Chat Messages Area */}
        <div className="chat-messages">
          {messages.length === 0 ? (
            <div className="chat-empty">
              <p className="rag-start">Start a conversation!</p>
              <p className="rag-desc">Type your question below to get started.</p>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`chat-message ${message.sender === 'user' ? 'user-message' : 'bot-message'}`}
              >
                <div className={`message-bubble ${message.sender === 'user' ? 'user-bubble' : 'bot-bubble'}`}>
                  <p className="message-text">{message.text}</p>
                  <span className="message-timestamp">
                    {message.timestamp}
                  </span>
                </div>
              </div>
            ))
          )}
          {isLoading && (
            <div className="chat-message bot-message">
              <div className="message-bubble bot-bubble">
                <div className="loading-dots">
                  <div className="dot"></div>
                  <div className="dot"></div>
                  <div className="dot"></div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Message Input Area */}
        <form onSubmit={handleSendMessage} className="chat-input-container">
          <input
            type="text"
            className="rag-input"
            placeholder="Type your message..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            disabled={isLoading || !isAuthReady}
          />
          <button
            type="submit"
            className="rag-send"
            disabled={isLoading || !isAuthReady}
          >
            {isLoading ? (
              <span className="loading-spinner">...</span>
            ) : (
              <>
                Send
                <span className="rag-arrow">←</span>
              </>
            )}
          </button>
        </form>
      </div>
      {/* Feedback Section */}
      <div
        className="feedback-section"
        style={{
          width: '100%',
          maxWidth: '900px',
          margin: '0 auto',
          background: '#f8f9fa',
          borderRadius: '18px',
          boxShadow: '0 2px 12px rgba(60, 60, 120, 0.07)',
          position: 'relative',
          zIndex: 10,
          boxSizing: 'border-box',
        }}
      >
        <h2 className="feedback-title" style={{fontSize: '1.5rem', color: '#2563eb', marginBottom: '1rem'}}>Feedback</h2>
        <form className="feedback-form" style={{display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center', width: '100%'}} onSubmit={handleFeedbackSubmit}>
          <textarea
            className="feedback-textarea"
            placeholder="Share your feedback or suggestions..."
            rows={3}
            style={{resize: 'vertical', minHeight: 60, fontSize: '1rem', padding: '0.7rem 1rem', borderRadius: 12, border: '1px solid #d1d5db', background: '#fff', color: '#222', width: '95%', boxSizing: 'border-box'}}
            value={feedbackText}
            onChange={e => setFeedbackText(e.target.value)}
          />
          <div className="feedback-upload-row" style={{display: 'flex', alignItems: 'center', gap: '1rem', width: '95%'}}>
            <label htmlFor="feedback-file" className="feedback-upload-label" style={{fontSize: '1rem', color: '#444'}}>
              Upload a file:
            </label>
            <input
              type="file"
              id="feedback-file"
              className="feedback-file-input"
              accept=".json,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              style={{fontSize: '1rem'}}
              onChange={handleFeedbackFileChange}
            />
          </div>
          {feedbackFile && (
            <div style={{width: '95%', display: 'flex', alignItems: 'center', marginTop: '0.5rem'}}>
              <span style={{marginRight: '0.5rem', fontSize: '1.2rem', color: '#a21caf'}}>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" style={{verticalAlign: 'middle'}}>
                  <path d="M6 2a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7.83a2 2 0 0 0-.59-1.41l-3.83-3.83A2 2 0 0 0 10.17 2H6zm0 2h4v4h4v8H6V4zm6 0.41L16.59 7H12V2.41z" />
                </svg>
              </span>
              <a
                href={URL.createObjectURL(feedbackFile)}
                target="_blank"
                rel="noopener noreferrer"
                style={{color: '#2563eb', textDecoration: 'underline', fontSize: '1rem', fontWeight: 500}}
              >
                {feedbackFile.name}
              </a>
            </div>
          )}
          <button
            type="submit"
            className="feedback-submit"
            style={{background: 'linear-gradient(90deg, #2563eb 60%, #a21caf 100%)', color: '#fff', border: 'none', borderRadius: 12, padding: '0.7rem 2rem', fontSize: '1.1rem', fontWeight: 600, cursor: 'pointer', boxShadow: '0 2px 8px rgba(60, 60, 120, 0.10)', transition: 'background 0.2s, box-shadow 0.2s'}}
          >
            Submit Feedback
          </button>
          {feedbackStatus && <div style={{marginTop: '0.5rem', color: feedbackStatus.includes('success') ? 'green' : 'red'}}>{feedbackStatus}</div>}
        </form>
      </div>
    </div>
  );
}

export default ChatUI;
