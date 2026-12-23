import { Box, Card, CardContent, Divider, Skeleton, Stack } from "@mui/material";

export default function EventCardSkeleton() {
  return (
    <Card
      elevation={0}
      sx={{
        width: "100%",
        borderRadius: 3,
        border: "1px solid",
        borderColor: "divider",
      }}
    >
      <CardContent sx={{ p: 2.25, "&:last-child": { pb: 2.25 } }}>
        <Stack spacing={1.5}>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="flex-start"
            gap={1}
          >
            <Box minWidth={0} flex={1}>
              <Skeleton variant="text" width="72%" height={28} />
              <Skeleton variant="text" width="48%" height={20} />
            </Box>
            <Skeleton variant="circular" width={28} height={28} />
          </Box>

          <Box display="flex" alignItems="center" gap={1}>
            <Skeleton variant="rounded" width={72} height={24} />
            <Skeleton variant="rounded" width={108} height={24} />
          </Box>

          <Divider />

          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
          >
            <Box display="flex" gap={0.5}>
              <Skeleton variant="circular" width={28} height={28} />
              <Skeleton variant="circular" width={28} height={28} />
            </Box>
            <Skeleton variant="rounded" width={88} height={24} />
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
