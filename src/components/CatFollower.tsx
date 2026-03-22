import React, { useState, useEffect, useRef } from 'react';
import { motion, useSpring } from 'motion/react';
import { cn } from '../lib/utils';

export const CatFollower = () => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isMoving, setIsMoving] = useState(false);
  const [direction, setDirection] = useState<'left' | 'right'>('right');
  const lastX = useRef(0);

  const springConfig = { damping: 25, stiffness: 120 };
  const x = useSpring(0, springConfig);
  const y = useSpring(0, springConfig);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
      setIsMoving(true);
      
      if (e.clientX > lastX.current) {
        setDirection('right');
      } else if (e.clientX < lastX.current) {
        setDirection('left');
      }
      lastX.current = e.clientX;

      // Reset isMoving after a delay
      const timeout = setTimeout(() => setIsMoving(false), 150);
      return () => clearTimeout(timeout);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    // Offset to center the cat on the cursor
    x.set(mousePos.x - 30);
    y.set(mousePos.y - 30);
  }, [mousePos, x, y]);

  return (
    <motion.div
      style={{
        position: 'fixed',
        left: 0,
        top: 0,
        x,
        y,
        pointerEvents: 'none',
        zIndex: 9999,
      }}
      animate={{
        rotate: isMoving ? [0, -10, 10, 0] : 0,
        scale: isMoving ? 1.1 : 1,
      }}
      transition={{
        rotate: { repeat: isMoving ? Infinity : 0, duration: 0.3 },
      }}
    >
      <div className="relative">
        <img
          src="https://cdn-icons-png.flaticon.com/512/616/616430.png"
          alt="Cat"
          className={cn(
            "w-16 h-16 transition-transform duration-200 drop-shadow-lg",
            direction === 'left' ? "scale-x-[-1]" : ""
          )}
          referrerPolicy="no-referrer"
        />
        {/* Red heart from the image */}
        <motion.div
          animate={{
            y: [-5, -15, -5],
            opacity: [0.6, 1, 0.6],
            scale: [1, 1.2, 1],
          }}
          transition={{
            repeat: Infinity,
            duration: 2,
          }}
          className="absolute -top-4 -right-2 text-red-500 text-xl"
        >
          ❤️
        </motion.div>
      </div>
    </motion.div>
  );
};
