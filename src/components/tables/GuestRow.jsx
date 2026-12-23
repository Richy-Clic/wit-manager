import React from "react";
import PropTypes from "prop-types";

import {
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@mui/material";

import { getStringAttendance } from "../../utils/guestUtils.js";
import { getGuestActions } from "../../constants/guestActions.jsx";

import RowActions from "../RowActions.jsx";
import ChipState from "../ChipState.jsx";
import MotionCollapse from "../motion/MotionCollapse.jsx";

const GuestRow = ({
  g,
  isSelected,
  handleSelectRow,
  onSend,
  sending,
  eventId,
  entering,
  exiting,
  delay,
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
    <TableRow>
      <TableCell
        colSpan={5}
        sx={{
          p: 0,
          borderBottom: exiting ? 0 : undefined,
        }}
      >
        <MotionCollapse entering={entering} exiting={exiting} delay={delay}>
          <Table size="medium" sx={{ width: "100%", tableLayout: "fixed" }}>
            <TableBody>
              <TableRow
                hover
                sx={{
                  bgcolor: entering ? "action.hover" : "transparent",
                  transition: "background-color .42s ease",
                }}
              >
                <TableCell padding="checkbox" sx={{ width: 58 }}>
                  <Checkbox
                    size="small"
                    checked={isSelected()}
                    onChange={() => handleSelectRow(g.id)}
                    disabled={exiting}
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

                <TableCell align="right" sx={{ width: 56 }}>
                  <RowActions row={g} actions={actions} loading={sending} />
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </MotionCollapse>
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
  eventId: PropTypes.string,
  entering: PropTypes.bool,
  exiting: PropTypes.bool,
  delay: PropTypes.number,
};

GuestRow.defaultProps = {
  sending: false,
  entering: false,
  exiting: false,
  delay: 0,
};

export default React.memo(GuestRow);
