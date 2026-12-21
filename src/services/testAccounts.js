// Test accounts for VinTravel - Use these credentials to login

export const TEST_ACCOUNTS = [
  {
    id: 'test-user',
    role: 'user',
    name: 'Người dùng Test',
    email: 'user@test.com',
    password: '123456',
    phone: '0901234567',
    description: 'Tài khoản khách hàng - full quyền user',
  },
  {
    id: 'test-admin',
    role: 'admin',
    name: 'Quản trị viên',
    email: 'admin@test.com',
    password: '123456',
    phone: '0900000001',
    description: 'Tài khoản Admin - quản lý toàn hệ thống',
  },
  {
    id: 'test-partner',
    role: 'partner',
    name: 'Đối tác Test',
    email: 'partner@test.com',
    password: '123456',
    phone: '0900000002',
    description: 'Tài khoản Đối tác - quản lý dịch vụ riêng',
  },
];

// Export for easy import
export default TEST_ACCOUNTS;
