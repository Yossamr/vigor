import React from 'react';
import { motion } from 'motion/react';

export function AnimatedBackground() {
  return (
    <div className="fixed inset-0 -z-0 overflow-hidden pointer-events-none">
      {/* Deep Background Base */}
      <div className="absolute inset-0 bg-[#050505]" />

      {/* Main Animated Glows - Increased Opacity */}
      <motion.div 
        animate={{
          x: [0, 150, -100, 0],
          y: [0, -100, 100, 0],
          scale: [1, 1.3, 0.8, 1],
          opacity: [0.08, 0.12, 0.08]
        }}
        transition={{
          duration: 15,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className="absolute top-[-20%] left-[-10%] w-[80%] h-[80%] bg-[#b4ff00] blur-[150px] rounded-full"
      />

      <motion.div 
        animate={{
          x: [0, -150, 100, 0],
          y: [0, 150, -100, 0],
          scale: [1, 0.7, 1.2, 1],
          opacity: [0.05, 0.08, 0.05]
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] bg-[#b4ff00] blur-[130px] rounded-full"
      />

      {/* Floating Particles for more "action" */}
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          initial={{ 
            x: Math.random() * 100 + "%", 
            y: Math.random() * 100 + "%",
            opacity: 0 
          }}
          animate={{
            y: ["-10%", "110%"],
            opacity: [0, 0.15, 0],
            scale: [1, 1.5, 1]
          }}
          transition={{
            duration: 10 + Math.random() * 20,
            repeat: Infinity,
            delay: Math.random() * 10,
            ease: "linear"
          }}
          className="absolute w-1 h-1 bg-[#b4ff00] rounded-full blur-[1px]"
        />
      ))}

      {/* Grid Pattern - More visible */}
      <div className="absolute inset-0 opacity-[0.05] bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:50px_50px]"></div>
      
      {/* Radial overlay to darken edges */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#000_80%)]" />
    </div>
  );
}
