import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { signToken, signSocketToken, setTokenCookie, clearTokenCookie } from '../utils/token.js';

const sendAuth = (res, user, status = 200) => {
  const token = signToken(user._id);
  setTokenCookie(res, token);
  res.status(status).json({ success: true, token, user: user.toPublic() });
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.findOne({ email })) throw new ApiError(409, 'Email is already registered');

  // role is NOT taken from the request: everyone starts as "member"
  const user = await User.create({ name, email, password });
  sendAuth(res, user, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password'); // same message on purpose
  }
  sendAuth(res, user);
});

export const logout = asyncHandler(async (req, res) => {
  clearTokenCookie(res);
  res.json({ success: true, message: 'Logged out' });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toPublic() });
});


// Used by the frontend to open the Socket.io connection (works even when cookies are blocked cross-site)
export const getSocketToken = asyncHandler(async (req, res) => {
  res.json({ success: true, token: signSocketToken(req.user._id) });
});