import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Box, Button, Container, Paper, Typography } from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import { toast } from "sonner";
import { useEvents } from "../hooks/useEvents.js";
import LoadingButton from "../components/LoadingButton.jsx";
import PageTitle from "../components/PageTitle.jsx";
import ImageUploadSkeleton from "../components/skeletons/ImageUploadSkeleton.jsx";

import ImageUploader from "../components/ImageUploader";
import getStoragePathFromUrl from "../utils/getStoragePathFromUrl.js";
import { logger } from "../lib/logger.js";

export default function UploadPictures() {
  const { event_id } = useParams();

  const [headerImage, setHeaderImage] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]);
  const { images, getImages, uploadImages, deleteImagesFromStorage, deleteImagesFromDB, loadingImgages } = useEvents();
  const [deletedImages, setDeletedImages] = useState([]);
  const [saving, setSaving] = useState(false);
  const [imagesReady, setImagesReady] = useState(false);
  const fetchStartedRef = useRef(false);


  const handleUpload = async () => {
    if (saving) return;

    setSaving(true);

    try {
      let didDelete = false;
      let didUpload = false;

      // 🧹 DELETE
      if (deletedImages.length > 0) {
        await deleteImagesFromStorage(deletedImages);
        await deleteImagesFromDB(deletedImages, event_id);
        didDelete = true;
      }

      // 📤 UPLOAD
      const result = await uploadImages({
        eventId: event_id,
        headerImage,
        galleryImages
      });

      if (result.success) {
        didUpload = true;
      } else if (!result.warning) {
        throw result.error;
      }

      // 🔄 REFRESH
      if (didDelete || didUpload) {
        await getImages(event_id);
      }

      // 🎯 SINGLE TOAST LOGIC
      if (didDelete && didUpload) {
        toast.success("Imágenes actualizadas correctamente");
      } else if (didDelete) {
        toast.success(
          deletedImages.length > 1
            ? "Imágenes eliminadas correctamente"
            : "Imagen eliminada correctamente"
        );
      } else if (didUpload) {
        toast.success("Imágenes subidas correctamente");
      } else {
        toast("No hay cambios");
      }

      // 🧼 CLEAN STATE
      setDeletedImages([]);

    } catch (error) {
      logger.error("Error updating event pictures:", error);
      toast.error("Error: " + error.message);
    } finally {
      setSaving(false);
    }
  };
  
  useEffect(() => {
    if (!event_id) return;

    fetchStartedRef.current = false;
    setImagesReady(false);
    getImages(event_id);
  }, [event_id, getImages]);

  useEffect(() => {
    if (loadingImgages) {
      fetchStartedRef.current = true;
      return;
    }

    if (fetchStartedRef.current) {
      setImagesReady(true);
    }
  }, [loadingImgages]);

  useEffect(() => {
    if (!images) return;

    const timestamp = Date.now();
    const header = images.find((img) => img.type === "header")?.url || null;
    const gallery = images.filter((img) => img.type === "gallery").map((img) => img.url);

    setHeaderImage(header ? `${header}?t=${timestamp}` : null);
    setGalleryImages(gallery ? gallery.map(url => `${url}?t=${timestamp}`) : []);
  }, [images]);

  const showSkeletons = !imagesReady;

  return (
    <Container maxWidth="lg">
      <Button
        component={Link}
        to="/events"
        variant="text"
        startIcon={<ArrowBackRoundedIcon />}
        sx={{
          textTransform: "none",
          fontWeight: 600,
          color: "text.secondary",
          borderRadius: 2,
          px: 1.5,
          "&:hover": {
            color: "text.primary",
            bgcolor: "action.hover",
          },
        }}
      >
        Volver a mis eventos
      </Button>

      <Box mb={3}>
        <PageTitle>Imágenes del Evento</PageTitle>
        <Typography variant="body2" color="text.secondary" mt={0.5}>
          Agrega una portada y hasta 5 imágenes para la galería
        </Typography>
      </Box>

      <Paper
        elevation={0}
        sx={{
          borderRadius: 3,
          border: "1px solid",
          borderColor: "divider",
          p: { xs: 2.5, md: 4 },
          bgcolor: "background.paper",
        }}
      >
        {showSkeletons ? (
          <ImageUploadSkeleton />
        ) : (
          <>
            <ImageUploader
              label="Imagen Encabezado"
              files={headerImage}
              setFiles={setHeaderImage}
              type="header"
              disabled={saving}
            />

            <Box mt={3}>
              <ImageUploader
                multiple
                label="Galería de Fotos"
                files={galleryImages}
                setFiles={setGalleryImages}
                type="gallery"
                disabled={saving}
                onRemove={(file) => {
                  if (typeof file === "string") {
                    const path = getStoragePathFromUrl(file);
                    setDeletedImages((prev) => [...prev, path]);
                  }
                }}
              />
            </Box>
          </>
        )}

        <Box mt={4} display="flex" justifyContent="flex-end">
          <LoadingButton
            variant="contained"
            onClick={handleUpload}
            loading={saving}
            loadingText="Guardando..."
            disabled={showSkeletons}
          >
            Guardar Imágenes
          </LoadingButton>
        </Box>
      </Paper>
    </Container>
  );
}
