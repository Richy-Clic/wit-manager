import React from "react";
import PropTypes from "prop-types";

import {
  Checkbox,
  TableCell,
  TableRow,
  CircularProgress,
} from "@mui/material";

import { getStringAttendance } from "../../utils/guestUtils.js";
import { getGuestActions } from "../../constants/guestActions.jsx";

import RowActions from "../RowActions.jsx";
import ChipState from "../ChipState.jsx";

const GuestRow = ({
  g,
  isSelected,
  handleSelectRow,
  onSend,
  sending,
  eventId,
}) => {
  const attendance = getStringAttendance(g);
  console.log(g)
  const actions = getGuestActions({
    guest: g,
    eventId,
    sending,
    handleSend: () => onSend(g),
    openAlertConfirm: () => {},
  }).filter(
    (action) =>
      !action.danger &&
      !String(action.label || "")
        .toLowerCase()
        .includes("eliminar")
  );

  return (
    <TableRow hover>
      <TableCell padding="checkbox">
        <Checkbox
          size="small"
          checked={isSelected()}
          onChange={() => handleSelectRow(g.id)}
        />
      </TableCell>

      <TableCell>
        {g.name}
      </TableCell>

      <TableCell>
        {g.phone || "—"}
      </TableCell>

      <TableCell>
        <ChipState state={attendance} />
      </TableCell>

      <TableCell align="right">
        {sending ? (
          <CircularProgress size={20} />
        ) : (
          <RowActions row={g} actions={actions} />
        )}
      </TableCell>
    </TableRow>
  );
};

GuestRow.propTypes = {
  g: PropTypes.object.isRequired,
  isSelected: PropTypes.func.isRequired,
  handleSelectRow: PropTypes.func.isRequired,
  onSend: PropTypes.func.isRequired,
  sending: PropTypes.bool,
  eventId: PropTypes.string
};

GuestRow.defaultProps = {
  sending: false,
};

export default React.memo(GuestRow);