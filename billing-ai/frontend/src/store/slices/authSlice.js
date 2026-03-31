import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

export const login = createAsyncThunk('auth/login', async (creds, { rejectWithValue }) => {
  try {
    const { data } = await axios.post('/api/auth/login', creds);
    localStorage.setItem('token', data.token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
    return data;
  } catch(e) { return rejectWithValue(e.response?.data?.message || 'Login failed'); }
});

export const register = createAsyncThunk('auth/register', async (d, { rejectWithValue }) => {
  try {
    const { data } = await axios.post('/api/auth/register', d);
    localStorage.setItem('token', data.token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
    return data;
  } catch(e) { return rejectWithValue(e.response?.data?.message || 'Register failed'); }
});

export const loadUser = createAsyncThunk('auth/loadUser', async (_, { rejectWithValue }) => {
  try {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('No token');
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const { data } = await axios.get('/api/auth/me');
    return { user: data, token };
  } catch(e) { localStorage.removeItem('token'); return rejectWithValue('Session expired'); }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: { user: null, token: null, loading: false, error: null, isAuthenticated: false },
  reducers: {
    logout(state) {
      state.user = null; state.token = null; state.isAuthenticated = false;
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
    },
    clearError(state) { state.error = null; }
  },
  extraReducers: builder => {
    const handle = (thunk) => {
      builder.addCase(thunk.pending, s => { s.loading = true; s.error = null; })
        .addCase(thunk.fulfilled, (s, a) => { s.loading = false; s.isAuthenticated = true; s.user = a.payload.user; s.token = a.payload.token; })
        .addCase(thunk.rejected, (s, a) => { s.loading = false; s.error = a.payload; });
    };
    handle(login); handle(register); handle(loadUser);
  }
});

export const { logout, clearError } = authSlice.actions;
export default authSlice.reducer;
