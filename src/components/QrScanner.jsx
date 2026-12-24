import { useCallback, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Html5Qrcode } from "html5-qrcode";

import { Box, Typography } from "@mui/material";
import LoadingButton from "./LoadingButton.jsx";
import CameraAltOutlinedIcon from "@mui/icons-material/CameraAltOutlined";
import VideocamOffOutlinedIcon from "@mui/icons-material/VideocamOffOutlined";
import QrCode2RoundedIcon from "@mui/icons-material/QrCode2Rounded";
import { logger } from "../lib/logger.js";

const SCANNER_ID = "wit-checkin-qr-reader";

const QrScanner = ({ active, onScan }) => {
  const scannerRef = useRef(null);
  const onScanRef = useRef(onScan);
  const lastScanRef = useRef({ value: "", at: 0 });
  const [starting, setStarting] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  const stopScanner = useCallback(async () => {
    if (stopping) return;

    const scanner = scannerRef.current;
    scannerRef.current = null;

    if (!scanner) {
      setRunning(false);
      return;
    }

    setStopping(true);

    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
      await scanner.clear();
    } catch (err) {
      logger.error("Error al detener el escáner:", err);
    } finally {
      setStopping(false);
      setRunning(false);
    }
  }, [stopping]);

  const startScanner = () => {
    if (scannerRef.current || starting || running) return;
    setError("");
    setStarting(true);
  };

  useEffect(() => {
    if (!starting) return;

    let cancelled = false;

    const boot = async () => {
      try {
        const scanner = new Html5Qrcode(SCANNER_ID);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 8,
            qrbox: { width: 220, height: 220 },
          },
          (decodedText) => {
            const now = Date.now();
            if (
              decodedText === lastScanRef.current.value &&
              now - lastScanRef.current.at < 2500
            ) {
              return;
            }

            lastScanRef.current = { value: decodedText, at: now };
            onScanRef.current?.(decodedText);
          },
          () => {}
        );

        if (!cancelled) setRunning(true);
      } catch (err) {
        logger.error("Error al iniciar la cámara:", err);
        scannerRef.current = null;
        if (!cancelled) {
          setError(
            "No se pudo activar la cámara. Revisa los permisos del navegador."
          );
        }
      } finally {
        if (!cancelled) setStarting(false);
      }
    };

    boot();

    return () => {
      cancelled = true;
    };
  }, [starting]);

  useEffect(() => {
    if (!active) {
      stopScanner();
    }

    return () => {
      stopScanner();
    };
  }, [active]);

  const showCamera = running || starting;

  return (
    <Box>
      <Box
        sx={{
          position: "relative",
          minHeight: 260,
          borderRadius: 3,
          overflow: "hidden",
          bgcolor: showCamera ? "common.black" : "action.hover",
        }}
      >
        {!showCamera && (
          <Box
            sx={{
              minHeight: 260,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              px: 3,
              py: 3,
            }}
          >
            <QrCode2RoundedIcon
              sx={{ fontSize: 72, color: "primary.main", mb: 1.5 }}
            />
            <Typography fontWeight={700}>Escanea el código QR</Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5}>
              Usa la cámara de tu dispositivo para registrar la asistencia.
            </Typography>
          </Box>
        )}

        <Box
          id={SCANNER_ID}
          sx={{
            display: showCamera ? "block" : "none",
            width: "100%",
            minHeight: 260,
            "& video": {
              width: "100% !important",
              objectFit: "cover",
            },
          }}
        />
      </Box>

      <Box mt={2} display="flex" justifyContent="center">
        {running ? (
          <LoadingButton
            variant="outlined"
            startIcon={<VideocamOffOutlinedIcon />}
            onClick={stopScanner}
            loading={stopping}
            loadingText="Procesando..."
          >
            Detener cámara
          </LoadingButton>
        ) : (
          <LoadingButton
            variant="contained"
            startIcon={<CameraAltOutlinedIcon />}
            onClick={startScanner}
            loading={starting}
            loadingText="Procesando..."
            disabled={!active}
          >
            Activar cámara
          </LoadingButton>
        )}
      </Box>

      {error && (
        <Typography
          variant="body2"
          color="error"
          textAlign="center"
          mt={1.5}
        >
          {error}
        </Typography>
      )}
    </Box>
  );
};

QrScanner.propTypes = {
  active: PropTypes.bool.isRequired,
  onScan: PropTypes.func.isRequired,
};

export default QrScanner;
