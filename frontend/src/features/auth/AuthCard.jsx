import { Box, Card, CardContent, Container, Typography } from '@mui/material'
import FastfoodIcon from '@mui/icons-material/Fastfood'
import PageTransition from '../../components/PageTransition'

/** The small centred card used by the forgot password, reset password and verify email pages. */
export default function AuthCard({ title, subtitle, children }) {
  return (
    <PageTransition>
      <Container maxWidth="xs" sx={{ py: 6 }}>
        <Card
          sx={{
            borderRadius: 4,
            boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Box sx={{ textAlign: 'center', mb: 3 }}>
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '12px',
                  bgcolor: 'primary.main',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  mb: 1.5,
                }}
              >
                <FastfoodIcon sx={{ color: 'brand.onYellow', fontSize: 26 }} />
              </Box>
              <Typography variant="h4" component="h1" sx={{ fontWeight: 900, fontSize: { xs: '1.6rem', sm: '2rem' } }}>
                {title}
              </Typography>
              {subtitle && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {subtitle}
                </Typography>
              )}
            </Box>
            {children}
          </CardContent>
        </Card>
      </Container>
    </PageTransition>
  )
}
