// Utilitarios compartilhados para Google Places types

const GENERIC_PLACE_TYPES = new Set([
  'establishment', 'point_of_interest', 'health', 'political',
  'locality', 'geocode', 'premise', 'street_address', 'route',
  'floor', 'sublocality', 'sublocality_level_1', 'sublocality_level_2',
  'administrative_area_level_1', 'administrative_area_level_2',
  'administrative_area_level_3', 'country', 'postal_code',
  'neighborhood', 'colloquial_area', 'natural_feature',
  'store', 'food',
])

const TYPE_TO_PT: Record<string, string> = {
  physiotherapist: 'Fisioterapeuta',
  doctor: 'Médico',
  dentist: 'Dentista',
  hospital: 'Hospital',
  pharmacy: 'Farmácia',
  veterinary_care: 'Veterinário',
  lawyer: 'Advogado',
  accounting: 'Contabilidade',
  spa: 'Spa',
  gym: 'Academia',
  beauty_salon: 'Salão de Beleza',
  hair_care: 'Cabeleireiro',
  real_estate_agency: 'Imobiliária',
  restaurant: 'Restaurante',
  cafe: 'Café',
  bakery: 'Padaria',
  pet_store: 'Pet Shop',
  shopping_mall: 'Shopping',
  school: 'Escola',
  university: 'Universidade',
  insurance_agency: 'Seguradora',
  travel_agency: 'Agência de Viagens',
}

/** Remove types genericos e traduz para PT-BR */
export function filterPlacesTypes(types: string[]): string[] {
  return types
    .filter(t => !GENERIC_PLACE_TYPES.has(t))
    .map(t => TYPE_TO_PT[t] ?? t.replace(/_/g, ' '))
}
