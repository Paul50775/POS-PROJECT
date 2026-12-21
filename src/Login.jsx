
import { useState } from "react";
import { API_URL } from "./api";

function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      let response;

      // Retry the connection up to 4 times
      for (let attempt = 1; attempt <= 4; attempt++) {
        try {
          response = await fetch(`${API_URL}/api/auth/login`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              username,
              password,
            }),
          });

          // Retry temporary server errors
          if (response.status < 500 || attempt === 4) {
            break;
          }
        } catch (err) {
          // Stop after the fourth failed attempt
          if (attempt === 4) {
            throw err;
          }
        }

        setError(`Connecting to server... Attempt ${attempt + 1} of 4`);

        // Wait 5 seconds before trying again
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Invalid username or password.");
        return;
      }

      localStorage.setItem("token", data.token);

      onLogin({
        ...data.user,
        token: data.token,
      });
    } catch (error) {
      setError("Could not connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <form className="login-form" onSubmit={handleLogin}>
        <h2>Supermarket Login</h2>

        <label>Username</label>
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />

        {error && <p className="login-error">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "Connecting / Logging in..." : "Login"}
        </button>
      </form>
    </div>
  );
}

export default Login;
