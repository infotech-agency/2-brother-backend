const bcrypt = require("bcryptjs");
const { OAuth2Client } = require("google-auth-library");
const Admin = require("../models/Admin");
const User = require("../models/User");
const token = require("../utils/generateToken");
const { fail, send } = require("../utils/http");

const google = new OAuth2Client();

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const admin = await Admin.findOne({ email }).select("+password");
  if (!admin || !(await bcrypt.compare(password, admin.password)))
    fail(401, "Invalid email or password");
  send(res, {
    token: token(admin.id, "admin"),
    admin: { id: admin.id, email: admin.email },
  });
};

exports.google = async (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID) fail(503, "Google Sign-In is unavailable");
  let profile;
  try {
    const ticket = await google.verifyIdToken({
      idToken: req.body.idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    profile = ticket.getPayload();
  } catch {
    fail(401, "Invalid Google ID token");
  }
  if (!profile?.sub || !profile.email || !profile.email_verified)
    fail(401, "A verified Google email is required");
  const user = await User.findOneAndUpdate(
    { googleId: profile.sub },
    {
      name: profile.name || "",
      email: profile.email,
      avatar: profile.picture || "",
    },
    { upsert: true, new: true, runValidators: true },
  );
  send(res, { token: token(user.id, "user"), user });
};

exports.me = (req, res) => {
  if (!req.user) fail(401, "Sign in first");
  send(res, req.user);
};
