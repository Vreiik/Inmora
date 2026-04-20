/**
 * Datos de ejemplo para favoritos e historial de reseñas del usuario.
 * En producción vendrían del backend y solo se mostrarían con sesión iniciada.
 */

export type ProfileFavorite = {
  id: string;
  title: string;
  subtitle: string;
  kind: "building" | "agency" | "developer";
  savedAt: string;
  /** Texto para abrir búsqueda y localizar la ficha / publicación. */
  openQuery: string;
};

export type ProfileMyReview = {
  id: string;
  targetTitle: string;
  targetSubtitle: string;
  excerpt: string;
  rating: number;
  postedAt: string;
  openQuery: string;
};

export const MOCK_PROFILE_FAVORITES: ProfileFavorite[] = [
  {
    id: "f1",
    title: "Edificio Luxor",
    subtitle: "Las Condes · Av. Las Condes 1234",
    kind: "building",
    savedAt: "12 abr 2026",
    openQuery: "Edificio Luxor",
  },
  {
    id: "f2",
    title: "Inmobiliaria Horizonte RM",
    subtitle: "Las Condes · Vitacura",
    kind: "agency",
    savedAt: "8 abr 2026",
    openQuery: "Inmobiliaria Horizonte",
  },
  {
    id: "f3",
    title: "Torre Costanera",
    subtitle: "Providencia",
    kind: "building",
    savedAt: "2 abr 2026",
    openQuery: "Torre Costanera",
  },
];

export const MOCK_PROFILE_MY_REVIEWS: ProfileMyReview[] = [
  {
    id: "r1",
    targetTitle: "Edificio Luxor",
    targetSubtitle: "Las Condes",
    excerpt:
      "Muy buena luminosidad y accesos. La recepción respondió rápido a mis dudas.",
    rating: 5,
    postedAt: "10 abr 2026",
    openQuery: "Edificio Luxor",
  },
  {
    id: "r2",
    targetTitle: "Metro Sur Propiedades",
    targetSubtitle: "Ñuñoa",
    excerpt: "Trato profesional en la visita. Aún evaluando opciones.",
    rating: 4,
    postedAt: "28 mar 2026",
    openQuery: "Metro Sur Propiedades",
  },
  {
    id: "r3",
    targetTitle: "Parque Arauco",
    targetSubtitle: "Las Condes",
    excerpt: "Zona cómoda para desplazarse, estacionamiento algo justo.",
    rating: 4,
    postedAt: "15 mar 2026",
    openQuery: "Parque Arauco",
  },
];
