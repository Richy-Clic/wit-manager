
import PropTypes from "prop-types";
import { Checkbox, TableRow } from "@mui/material";

import {
  StyledTableCell,
  StyledTableHead,
} from "../../styles/index.js";

const TableHeader = ({
  isAllSelected,
  isIndeterminate,
  handleSelectAll,
  columns,
}) => {
  return (
    <StyledTableHead>
      <TableRow>
        <StyledTableCell padding="checkbox">
          <Checkbox
            checked={isAllSelected}
            indeterminate={isIndeterminate}
            onChange={handleSelectAll}
          />
        </StyledTableCell>

        {columns.map((column) => (
          <StyledTableCell
            key={column.id}
            align={column.align}
            style={{ minWidth: column.minWidth }}
          >
            {column.label}
          </StyledTableCell>
        ))}

        {/* Columna reservada para acciones */}
        <StyledTableCell
          padding="none"
          sx={{ width: 56, minWidth: 56 }}
        />
      </TableRow>
    </StyledTableHead>
  );
};

TableHeader.propTypes = {
  isAllSelected: PropTypes.bool.isRequired,
  isIndeterminate: PropTypes.bool.isRequired,
  handleSelectAll: PropTypes.func.isRequired,
  columns: PropTypes.array.isRequired,
};

export default TableHeader;
