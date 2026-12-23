import { forwardRef } from "react";
import PropTypes from "prop-types";
import { Box, Button, CircularProgress } from "@mui/material";

const LoadingButton = forwardRef(function LoadingButton(
  {
    loading = false,
    loadingText,
    children,
    disabled = false,
    startIcon,
    endIcon,
    onClick,
    ...props
  },
  ref
) {
  const handleClick = (event) => {
    if (loading) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    onClick?.(event);
  };

  return (
    <Button
      {...props}
      ref={ref}
      disabled={disabled || loading}
      onClick={handleClick}
      aria-busy={loading || undefined}
      startIcon={loading ? undefined : startIcon}
      endIcon={loading ? undefined : endIcon}
    >
      <Box
        component="span"
        sx={{
          display: "inline-grid",
          alignItems: "center",
          justifyItems: "center",
        }}
      >
        <Box
          component="span"
          sx={{
            gridArea: "1 / 1",
            visibility: loading ? "hidden" : "visible",
            display: "inline-flex",
            alignItems: "center",
          }}
        >
          {loading && startIcon}
          {children}
          {loading && endIcon}
        </Box>

        {loading && (
          <Box
            component="span"
            sx={{
              gridArea: "1 / 1",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 1,
            }}
          >
            <CircularProgress size={16} thickness={5} color="inherit" />
            {loadingText}
          </Box>
        )}
      </Box>
    </Button>
  );
});

LoadingButton.propTypes = {
  loading: PropTypes.bool,
  loadingText: PropTypes.node,
  children: PropTypes.node,
  disabled: PropTypes.bool,
  startIcon: PropTypes.node,
  endIcon: PropTypes.node,
  onClick: PropTypes.func,
};

export default LoadingButton;
