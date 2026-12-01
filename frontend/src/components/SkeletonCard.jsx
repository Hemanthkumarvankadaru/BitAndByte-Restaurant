import { Card, CardContent, Skeleton, Box } from '@mui/material'

export function SkeletonCard() {
  return (
    <Card
      sx={{
        height: { xs: 320, sm: 340, md: 350 },
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 3,
        border: '1px solid', borderColor: 'divider',
        overflow: 'hidden',
        background: 'background.paper',
        boxSizing: 'border-box',
      }}
    >
      <Skeleton
        variant="rectangular"
        animation="wave"
        sx={{
          height: { xs: 140, sm: 155, md: 165 },
          bgcolor: 'brand.softer',
          flexShrink: 0,
        }}
      />
      <CardContent
        sx={{
          flexGrow: 1,
          p: { xs: 1.25, sm: 1.5, md: 2 },
          display: 'flex',
          flexDirection: 'column',
          boxSizing: 'border-box',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 0.5,
            minHeight: { xs: 38, sm: 40, md: 42 },
          }}
        >
          <Skeleton variant="text" width="75%" height={24} animation="wave" />
          <Skeleton variant="rounded" width={15} height={15} animation="wave" />
        </Box>
        <Box sx={{ minHeight: { xs: 30, sm: 32, md: 34 }, mb: 1 }}>
          <Skeleton variant="text" width="100%" height={14} animation="wave" />
          <Skeleton variant="text" width="60%" height={14} animation="wave" />
        </Box>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mt: 'auto',
            pt: 0.8,
            borderTop: '1px dashed', borderTopColor: 'divider',
            minHeight: 38,
          }}
        >
          <Skeleton variant="text" width={50} height={24} animation="wave" />
          <Skeleton variant="rounded" width={70} height={30} animation="wave" sx={{ borderRadius: 2 }} />
        </Box>
      </CardContent>
    </Card>
  )
}

export function SkeletonGrid({ count = 12 }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'repeat(2, 1fr)',      // phones: 2 cards in a row
          sm: 'repeat(3, 1fr)',      // tablets: 3 cards in a row
          md: 'repeat(4, 1fr)',      // laptops: 4 cards in a row
          lg: 'repeat(4, 1fr)',      // standard desktop: 4 cards in a row
          xl: 'repeat(6, 1fr)',      // big screens: 6 cards in a row
        },
        gap: { xs: 1.5, sm: 2, md: 2.5 },
        width: '100%',
      }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </Box>
  )
}
