import PropTypes from "prop-types";
import {
  Box,
  Divider,
  Skeleton,
  TableCell,
  TableRow,
} from "@mui/material";

export function GuestTableSkeleton({ rows = 5 }) {
  return Array.from({ length: rows }).map((_, index) => (
    <TableRow key={index}>
      <TableCell padding="checkbox">
        <Skeleton variant="rounded" width={18} height={18} />
      </TableCell>
      <TableCell>
        <Skeleton variant="text" width="70%" />
      </TableCell>
      <TableCell>
        <Skeleton variant="text" width="55%" />
      </TableCell>
      <TableCell>
        <Skeleton variant="rounded" width={92} height={24} />
      </TableCell>
      <TableCell align="right" sx={{ width: 56 }}>
        <Skeleton variant="circular" width={28} height={28} sx={{ ml: "auto" }} />
      </TableCell>
    </TableRow>
  ));
}

export function GuestMobileSkeleton({ rows = 5 }) {
  return Array.from({ length: rows }).map((_, index) => (
    <Box key={index}>
      <Box
        display="flex"
        alignItems="center"
        gap={1}
        px={1.5}
        py={1.25}
      >
        <Skeleton variant="rounded" width={18} height={18} />
        <Box flex={1} minWidth={0}>
          <Skeleton variant="text" width="62%" />
          <Skeleton variant="rounded" width={84} height={22} sx={{ mt: 0.5 }} />
        </Box>
        <Skeleton variant="circular" width={28} height={28} />
      </Box>
      <Divider />
    </Box>
  ));
}

export function CheckInRowSkeleton({ rows = 5 }) {
  return Array.from({ length: rows }).map((_, index) => (
    <Box
      key={index}
      display="flex"
      alignItems="center"
      gap={1.5}
      p={1.25}
      borderRadius={2}
      bgcolor="action.hover"
    >
      <Skeleton variant="circular" width={36} height={36} />
      <Box flex={1} minWidth={0}>
        <Skeleton variant="text" width="48%" />
        <Skeleton variant="text" width="32%" />
      </Box>
      <Skeleton variant="rounded" width={78} height={24} />
      <Skeleton variant="rounded" width={88} height={32} />
    </Box>
  ));
}

GuestTableSkeleton.propTypes = {
  rows: PropTypes.number,
};

GuestMobileSkeleton.propTypes = {
  rows: PropTypes.number,
};

CheckInRowSkeleton.propTypes = {
  rows: PropTypes.number,
};
