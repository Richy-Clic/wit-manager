import { Box, Skeleton } from "@mui/material";

export default function ImageUploadSkeleton() {
  return (
    <Box>
      <Skeleton variant="text" width={160} height={28} sx={{ mb: 1 }} />
      <Skeleton
        variant="rounded"
        height={200}
        sx={{ borderRadius: 3 }}
      />

      <Skeleton variant="text" width={140} height={28} sx={{ mt: 3, mb: 1 }} />
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
          gap: 2,
        }}
      >
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton
            key={index}
            variant="rounded"
            height={120}
            sx={{ borderRadius: 3 }}
          />
        ))}
      </Box>
      <Skeleton variant="text" width={120} height={20} sx={{ mt: 1 }} />
    </Box>
  );
}
