import { useRef, useState, type ReactNode } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

interface Tilt3DCardProps {
  children: ReactNode;
  className?: string;
  wrapperClassName?: string;
  maxTilt?: number;
  glowColor?: string;
  delay?: number;
}

/**
 * Interactive 3D perspective card with spring-damped cursor tilt and specular glare.
 * Renders children directly inside the tilted surface so CSS Grid / Flex layouts work natively.
 */
export default function Tilt3DCard({
  children,
  className = "",
  wrapperClassName = "",
  maxTilt = 6,
  glowColor = "rgba(56, 189, 248, 0.16)",
  delay = 0,
}: Tilt3DCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const rotateX = useSpring(
    useTransform(mouseY, [0, 1], [maxTilt, -maxTilt]),
    { stiffness: 260, damping: 24 },
  );
  const rotateY = useSpring(
    useTransform(mouseX, [0, 1], [-maxTilt, maxTilt]),
    { stiffness: 260, damping: 24 },
  );

  const glareX = useTransform(mouseX, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(mouseY, [0, 1], ["0%", "100%"]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.22, 1, 0.36, 1] }}
      style={{ perspective: 1100 }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={handleMouseLeave}
      className={`relative ${wrapperClassName}`}
    >
      <motion.div
        style={{ rotateX, rotateY }}
        className={`relative overflow-hidden ${className}`}
      >
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
          style={{
            opacity: hovered ? 1 : 0,
            background: useTransform(
              [glareX, glareY],
              ([x, y]: string[]) =>
                `radial-gradient(420px circle at ${x} ${y}, ${glowColor}, transparent 65%)`,
            ),
          }}
        />
        {children}
      </motion.div>
    </motion.div>
  );
}
