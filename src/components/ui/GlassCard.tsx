import React from 'react';
import { motion, HTMLMotionProps } from 'motion/react';

interface GlassCardProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  className?: string;
  hoverScale?: boolean;
}

export function GlassCard({ children, className = '', hoverScale = false, ...props }: GlassCardProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={hoverScale ? { scale: 1.01, borderColor: 'rgba(180, 255, 0, 0.2)' } : undefined}
      className={`bg-[#0a0a0a]/80 backdrop-blur-md border border-[#1a1a1a] rounded-2xl p-6 shadow-[0_8px_32px_rgba(0,0,0,0.5)] transition-colors ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}
