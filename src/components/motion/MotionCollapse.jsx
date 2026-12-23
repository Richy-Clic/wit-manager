import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { Box, Collapse } from "@mui/material";

import {
  LIST_MOTION_MS,
  prefersReducedMotion,
} from "../../utils/actionTiming.js";

export default function MotionCollapse({
  entering = false,
  exiting = false,
  delay = 0,
  children,
}) {
  const reduceMotion = prefersReducedMotion();
  const [open, setOpen] = useState(!entering || reduceMotion);

  useEffect(() => {
    if (reduceMotion) {
      setOpen(!exiting);
      return undefined;
    }

    if (entering) {
      setOpen(false);
      const timeoutId = window.setTimeout(() => {
        setOpen(true);
      }, delay);
      return () => window.clearTimeout(timeoutId);
    }

    setOpen(!exiting);
    return undefined;
  }, [delay, entering, exiting, reduceMotion]);

  if (reduceMotion) {
    return children;
  }

  return (
    <Collapse in={open} timeout={LIST_MOTION_MS} unmountOnExit={false}>
      <Box
        sx={{
          opacity: exiting ? 0 : 1,
          transform: exiting
            ? "translateX(-10px)"
            : entering
              ? "translateY(0)"
              : "none",
          transition: "opacity .28s ease, transform .28s ease",
          animation: entering ? "witItemEnter .42s ease" : "none",
          animationDelay: entering ? `${delay}ms` : "0ms",
          animationFillMode: "both",
          "@keyframes witItemEnter": {
            from: {
              opacity: 0,
              transform: "translateY(10px)",
            },
            to: {
              opacity: 1,
              transform: "translateY(0)",
            },
          },
        }}
      >
        {children}
      </Box>
    </Collapse>
  );
}

MotionCollapse.propTypes = {
  entering: PropTypes.bool,
  exiting: PropTypes.bool,
  delay: PropTypes.number,
  children: PropTypes.node,
};
