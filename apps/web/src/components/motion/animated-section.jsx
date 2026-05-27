"use client";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
function AnimatedSection({
  children,
  className
}) {
  return <motion.section
    initial={{ opacity: 1, y: 0 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-80px" }}
    transition={{ duration: 0.55, ease: "easeOut" }}
    className={cn(className)}
  >
      {children}
    </motion.section>;
}
export {
  AnimatedSection
};
