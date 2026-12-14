import express from 'express';
import { Role, User } from '../db/models.js';
import { nextId } from '../db/database.js';
import { hashPassword, verifyPassword, signToken } from '../utils/auth.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = express.Router();

function formatUserResponse(user, role) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    role: role.code,
    role_name: role.name,
    is_active: Boolean(user.is_active),
  };
}

router.post('/register', asyncHandler(async (req, res) => {
  const { full_name, email, phone, password, address } = req.body || {};
  if (!full_name || !email || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ error: 'Định dạng email không hợp lệ.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 6 ký tự.' });
  }

  const role = await Role.findOne({ code: 'CUSTOMER' }).lean();
  if (!role) throw new Error('Thiếu cấu hình role CUSTOMER trong MongoDB.');

  try {
    const user = await User.create({
      id: await nextId('users'),
      role_id: role.id,
      full_name: String(full_name).trim(),
      email: normalizedEmail,
      phone: phone ? String(phone).trim() : null,
      password_hash: hashPassword(password),
      address: address ? String(address).trim() : null,
    });

    const token = signToken({ userId: user.id, role: role.code });
    res.status(201).json({ token, user: formatUserResponse(user, role) });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'Email này đã được đăng ký.' });
    }
    throw err;
  }
}));

router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập email và mật khẩu.' });
  }

  const user = await User.findOne({ email: String(email).trim().toLowerCase() }).lean();
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Email hoặc mật khẩu không chính xác.' });
  }
  if (!user.is_active) {
    return res.status(403).json({ error: 'Tài khoản của bạn đã bị khóa.' });
  }

  const role = await Role.findOne({ id: user.role_id }).lean();
  if (!role) throw new Error(`Không tìm thấy role ${user.role_id} của tài khoản ${user.id}.`);
  const token = signToken({ userId: user.id, role: role.code });
  res.json({ token, user: formatUserResponse(user, role) });
}));

router.get('/me', authenticate, (req, res) => {
  res.json({ user: formatUserResponse(req.user, req.user.role_doc) });
});

router.put('/me', authenticate, asyncHandler(async (req, res) => {
  const { full_name, phone, address } = req.body || {};
  if (!full_name || !String(full_name).trim()) {
    return res.status(400).json({ error: 'Họ tên không được để trống.' });
  }

  const updated = await User.findOneAndUpdate(
    { id: req.user.id },
    {
      $set: {
        full_name: String(full_name).trim(),
        phone: phone ? String(phone).trim() : null,
        address: address ? String(address).trim() : null,
        updated_at: new Date().toISOString(),
      },
    },
    { returnDocument: 'after', runValidators: true }
  ).lean();

  res.json({ user: formatUserResponse(updated, req.user.role_doc) });
}));

router.put('/me/password', authenticate, asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body || {};
  if (!current_password || !new_password) {
    return res.status(400).json({ error: 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới.' });
  }
  if (String(new_password).length < 6) {
    return res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
  }

  if (!verifyPassword(current_password, req.user.password_hash)) {
    return res.status(400).json({ error: 'Mật khẩu hiện tại không đúng.' });
  }

  await User.updateOne(
    { id: req.user.id },
    { $set: { password_hash: hashPassword(new_password), updated_at: new Date().toISOString() } }
  );
  res.json({ message: 'Đổi mật khẩu thành công.' });
}));

export default router;
