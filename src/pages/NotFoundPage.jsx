import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { Button } from '../components/common';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center max-w-md"
      >
        <div className="text-8xl font-bold text-[#0A68FF] mb-4">404</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Trang không tìm thấy</h1>
        <p className="text-gray-500 mb-8">
          Trang bạn đang tìm kiếm không tồn tại hoặc đã được di chuyển.
        </p>
        <Link to="/">
          <Button leftIcon={<Home size={18} />}>
            Quay về trang chủ
          </Button>
        </Link>
      </motion.div>
    </div>
  );
}
