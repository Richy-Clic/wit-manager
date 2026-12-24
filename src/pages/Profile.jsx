import { useEffect, useState } from "react";
import { Avatar, Box, Typography, CircularProgress, Paper, Container, Grid } from "@mui/material";
import { getCurrentUser } from "../services/getCurrentUser";
import { logger } from "../lib/logger.js";

export default function Profile() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadUser = async () => {
            setLoading(true);
            try {
                const currentUser = await getCurrentUser();
                setUser(currentUser);
            } catch (error) {
                logger.error("Error fetching user:", error);
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        loadUser();
    }, []);

    if (loading) {
        return <CircularProgress sx={{ display: "block", margin: "50px auto" }} />;
    }

    if (!user) {
        return <Typography align="center" sx={{ mt: 5 }}>No hay usuario logueado</Typography>;
    }

    return (
        <Grid container spacing={2}>
            <Container maxWidth="lg">
                <Box sx={{ maxWidth: 400, margin: "50px auto" }}>
                    <Paper sx={{ p: 3, textAlign: "center" }}>
                        <Avatar
                            alt={user.email}
                            src="/static/images/avatar/2.jpg"
                            sx={{ width: 80, height: 80, margin: "0 auto 20px" }}
                        />
                        <Typography variant="h6">Perfil</Typography>
                        <Typography variant="body1" sx={{ mt: 1 }}>
                            <strong>Email:</strong> {user.email}
                        </Typography>
                        <Typography variant="body2" sx={{ mt: 1 }}>
                            <strong>UUID:</strong> {user.id}
                        </Typography>
                    </Paper>
                </Box>
            </Container>
        </Grid >
    );
}
