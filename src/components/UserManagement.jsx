import { useEffect, useState } from "react";
import { API_URL } from "../api";

function UserManagement({ loggedInUser }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Cashier");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);

  const token = localStorage.getItem("token");

  // FETCH USERS
  const fetchUsers = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/auth/users", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch users.");
      }

      setUsers(data);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // CREATE USER
  const handleCreateUser = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/register",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            username,
            password,
            role,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create user.");
      }

      setMessage("User created successfully!");
      setUsername("");
      setPassword("");
      setRole("Cashier");

      fetchUsers();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  // DELETE USER
  const handleDeleteUser = async (userId, userName) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${userName}?`
    );

    if (!confirmed) return;

    setMessage("");

    try {
      const response = await fetch(
        `http://localhost:5000/api/auth/users/${userId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete user.");
      }

      setUsers((currentUsers) =>
  currentUsers.filter((user) => user.id !== userId)
);

setMessage("User deleted successfully!");
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <section className="user-management">
      <h2>User Management</h2>
      <p>Create new staff accounts.</p>

      <form onSubmit={handleCreateUser}>
        <label>Username</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />

        
        <label>Password (minimum 5 characters)</label>
<input
  type="password"
  value={password}
  onChange={(e) => setPassword(e.target.value)}
  minLength={5}
  required
/>

        <label>Role</label>
        <select
  value={role}
  onChange={(e) => setRole(e.target.value)}
>
  <option value="Cashier">Cashier</option>
  <option value="Accounts">Accounts</option>
  <option value="Pricing Office">Pricing Office</option>
  <option value="Admin">Admin</option>
</select>

        <button type="submit" disabled={loading}>
          {loading ? "Creating..." : "Create User"}
        </button>
      </form>

      {message && <p>{message}</p>}

      <hr />

      <h3>Registered Users</h3>

      {loadingUsers ? (
        <p>Loading users...</p>
      ) : users.length === 0 ? (
        <p>No users found.</p>
      ) : (
        <div className="users-list">
          {users.map((user) => (
            <div className="user-card" key={user.id}>
              <div>
                <strong>{user.username}</strong>
                <p>{user.role}</p>
              </div>

              {user.id !== loggedInUser.id && (
                <button
                  type="button"
                  className="delete-user-button"
                  onClick={() =>
                    handleDeleteUser(user.id, user.username)
                  }
                >
                  Delete
                </button>
              )}

              {user.id === loggedInUser.id && (
                <span>Current User</span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default UserManagement;