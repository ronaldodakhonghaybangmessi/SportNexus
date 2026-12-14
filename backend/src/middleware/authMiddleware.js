import { User, Role } from '../db/models.js';
import { verifyToken } from '../utils/auth.js';

async function loadUser(token) {
  const payload = verifyToken(token);
  if (!payload?.userId) return null;

  const user = await User.findOne({ id: Number(payload.userId) }).lean();
  if (!user) return null;

  const role = await Role.findOne({ id: user.role_id }).lean();
  if (!role) throw new Error(`Không tìm thấy role ${user.role_id} của tài khoản ${user.id}.`);
  return { ...user, role: role.code, role_name: role.name, role_doc: role };
}

export async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!token) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để tiếp tục.' });
  }

  try {
    const user = await loadUser(token);
    if (!user) return res.status(401).json({ error: 'Tài khoản không tồn tại hoặc phiên đăng nhập không hợp lệ.' });
    if (!user.is_active) {
      return res.status(403).json({ error: 'Tài khoản đã bị khóa. Vui lòng liên hệ Quản trị viên.' });
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!token) return next();

  try {
    const user = await loadUser(token);
    if (user?.is_active) req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Chưa xác thực người dùng.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Bạn không có quyền thực hiện chức năng này (Yêu cầu: ${allowedRoles.join(', ')}).`,
      });
    }
    next();
  };
}
