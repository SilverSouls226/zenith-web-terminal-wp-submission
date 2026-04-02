/**
 * ZENITH Authentication & User Data Module
 * Scopes user data files, commands, and stats to a specific user.
 */
const Auth = (() => {
  let currentUser = null;
  const USERS_KEY = 'zenith_users';

  function getUsers() {
    try { return JSON.parse(localStorage.getItem(USERS_KEY) || '{}'); }
    catch { return {}; }
  }

  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function login(username, password) {
    const users = getUsers();
    if (!users[username]) {
      return { success: false, message: 'User not found.' };
    }
    if (users[username].password !== password) {
      return { success: false, message: 'Incorrect password.' };
    }
    currentUser = username;
    
    // Initialize user session start if perfectly fresh
    const sessionKey = getUserKey('zenith_session_start');
    if (!localStorage.getItem(sessionKey)) {
      localStorage.setItem(sessionKey, Date.now().toString());
    }

    // Refresh profile UI if loaded
    if (typeof ProfileView !== 'undefined') ProfileView.refresh();
    else if (window.ProfileView) window.ProfileView.refresh();

    return { success: true, message: `Welcome back, ${username}.` };
  }

  function signUp(username, password) {
    const users = getUsers();
    if (users[username]) {
      return { success: false, message: 'Username already taken.' };
    }
    if (!username || username.trim() === '') {
      return { success: false, message: 'Invalid username.' };
    }
    
    users[username] = {
      password: password,
      created_at: Date.now()
    };
    saveUsers(users);
    
    // Automatically log in upon signup
    currentUser = username;
    
    const sessionKey = getUserKey('zenith_session_start');
    localStorage.setItem(sessionKey, Date.now().toString());

    if (typeof ProfileView !== 'undefined') ProfileView.refresh();
    else if (window.ProfileView) window.ProfileView.refresh();

    return { success: true, message: `User ${username} registered and logged in.` };
  }

  function logout() {
    currentUser = null;
    if (typeof ProfileView !== 'undefined') ProfileView.refresh();
    else if (window.ProfileView) window.ProfileView.refresh();
  }

  function getUserKey(baseKey) {
    if (currentUser) return `${baseKey}_${currentUser}`;
    return `${baseKey}_GUEST`;
  }

  function getCurrentUser() {
    return currentUser;
  }

  return { login, signUp, logout, getUserKey, getCurrentUser };
})();

window.Auth = Auth;
