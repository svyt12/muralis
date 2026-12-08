"use client";

import { Type, Image, Minus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface FloatingDockProps {
  onAddText: () => void;
  onAddImage: () => void;
  onAddSection: () => void;
  visible: boolean;
  isCreator?: boolean;
}

export default function FloatingDock({
  onAddText,
  onAddImage,
  onAddSection,
  visible,
  isCreator = false,
}: FloatingDockProps) {
  const actions = [
    {
      id: "add-text",
      icon: Type,
      label: "Add Text",
      onClick: onAddText,
      color: "#18181B",
    },
    {
      id: "add-image",
      icon: Image,
      label: "Add Image",
      onClick: onAddImage,
      color: "#18181B",
    },
    ...(isCreator
      ? [
          {
            id: "add-section",
            icon: Minus,
            label: "Section",
            onClick: onAddSection,
            color: "#18181B",
          },
        ]
      : []),
  ];

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="floating-dock"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          aria-label="Card actions toolbar"
        >
          {actions.map(({ id, icon: Icon, label, onClick }, i) => (
            <div key={id} className="flex items-center">
              {i > 0 && (
                <div
                  className="w-px h-5 mx-1"
                  style={{ background: "#EAEAEF" }}
                />
              )}
              <button
                id={id}
                type="button"
                onClick={onClick}
                className="flex items-center gap-1.5 px-3 py-2 rounded-full font-sans text-sm font-medium transition-all"
                style={{ color: "#18181B" }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "#F9F9FB";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
                aria-label={label}
              >
                <Icon size={15} strokeWidth={1.75} />
                <span className="hidden sm:inline">{label}</span>
              </button>
            </div>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
