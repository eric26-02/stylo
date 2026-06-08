export const demoCreators = [
  {
    id: 'demo-user-ines',
    username: 'ines.looks',
    displayName: 'Inês Costa',
    bio: 'Looks minimalistas, tons neutros e peças que parecem simples até reparares no corte.',
    followers: 1840,
    following: 216,
    avatar_url: '',
  },
  {
    id: 'demo-user-diogo',
    username: 'diogo.studio',
    displayName: 'Diogo Martins',
    bio: 'Streetwear limpo, sneakers e experiências entre moda e tecnologia.',
    followers: 1260,
    following: 180,
    avatar_url: '',
  },
  {
    id: 'demo-user-marta',
    username: 'marta.archive',
    displayName: 'Marta Reis',
    bio: 'Vintage, alfaiataria e camadas bege para dias compridos.',
    followers: 2310,
    following: 342,
    avatar_url: '',
  },
  {
    id: 'demo-user-sara',
    username: 'sara.curated',
    displayName: 'Sara Lima',
    bio: 'Capsule wardrobe com pequenos apontamentos de cor.',
    followers: 980,
    following: 144,
    avatar_url: '',
  },
  {
    id: 'demo-user-leonor',
    username: 'leonor.daily',
    displayName: 'Leonor Alves',
    bio: 'Looks reais para trabalho, café e fim de tarde.',
    followers: 1640,
    following: 277,
    avatar_url: '',
  },
]

const images = [
  'https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=1000&q=90',
  'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1000&q=90',
  'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=1000&q=90',
  'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=90',
  'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1000&q=90',
  'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=1000&q=90',
  'https://images.unsplash.com/photo-1495385794356-15371f348c31?auto=format&fit=crop&w=1000&q=90',
  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1000&q=90',
  'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=90',
  'https://images.unsplash.com/photo-1516762689617-e1cffcef479d?auto=format&fit=crop&w=1000&q=90',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=1000&q=90',
  'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=90',
]

const outfitSeeds = [
  ['Blazer navy e denim claro', 'Trabalho', 'O equilíbrio entre sério e descontraído para um dia cheio.'],
  ['Camadas bege de domingo', 'Casual', 'Malha leve, casaco comprido e sapatilhas sem esforço.'],
  ['Street neutral', 'Casual', 'Base preta, casaco creme e sneakers como ponto principal.'],
  ['Vestido fluido com botas', 'Festa', 'Romântico sem ficar demasiado óbvio.'],
  ['Alfaiataria vintage', 'Trabalho', 'Calças de cintura subida e camisa aberta com textura.'],
  ['Café depois das aulas', 'Casual', 'Jeans soltos, top branco e casaco curto.'],
  ['Look praia urbano', 'Praia', 'Linho, sandálias e mala pequena para andar o dia todo.'],
  ['Noite em tons escuros', 'Festa', 'Navy, preto e uma peça metalizada para levantar o look.'],
  ['Capsule workwear', 'Trabalho', 'Poucas peças, boas proporções e tudo combina.'],
  ['Desportivo limpo', 'Desportivo', 'Conforto primeiro, mas com silhueta pensada.'],
  ['Bege com apontamento vermelho', 'Casual', 'Um detalhe de cor muda tudo sem roubar a cena.'],
  ['Minimalismo de sexta', 'Casual', 'Camisa oversized, calça direita e acessórios pequenos.'],
]

export const demoOutfits = outfitSeeds.map(([name, occasion, description], index) => {
  const creator = demoCreators[index % demoCreators.length]
  const pieces = [
    { name: ['Blazer navy', 'Malha bege', 'Casaco creme', 'Vestido fluido'][index % 4], category: ['Casacos', 'Tops', 'Casacos', 'Vestidos'][index % 4], brand: ['Zara', 'COS', 'Uniqlo', 'Mango'][index % 4], color: ['Navy', 'Bege', 'Creme', 'Preto'][index % 4] },
    { name: ['Denim claro', 'Calça direita', 'Jeans soltos', 'Calças alfaiataria'][index % 4], category: 'Calças', brand: ['Levis', 'Massimo Dutti', 'Weekday', 'Vintage'][index % 4], color: ['Azul claro', 'Cinza', 'Azul', 'Carvão'][index % 4] },
    { name: ['Sapatilhas brancas', 'Botas pele', 'Loafers', 'Sandálias'][index % 4], category: 'Sapatos', brand: ['Adidas', 'Vagabond', 'Parfois', 'Birkenstock'][index % 4], color: ['Branco', 'Castanho', 'Preto', 'Bege'][index % 4] },
    { name: ['Mala pequena', 'Cinto fino', 'Óculos', 'Brincos prata'][index % 4], category: 'Acessórios', brand: ['Bimba y Lola', 'H&M', 'Ray-Ban', 'Local'][index % 4], color: ['Preto', 'Castanho', 'Tartaruga', 'Prata'][index % 4] },
  ]

  return {
    id: `demo-outfit-${index + 1}`,
    user_id: creator.id,
    name,
    occasion,
    description,
    image_url: images[index],
    is_public: true,
    likes_count: 28 + (index * 17) % 140,
    created_at: new Date(Date.now() - index * 3600000).toISOString(),
    is_demo: true,
    vibe: ['minimal', 'neutro', 'street', 'romântico', 'workwear'][index % 5],
    outfit_pieces: pieces.map((piece, pieceIndex) => ({
      id: `demo-piece-${index + 1}-${pieceIndex + 1}`,
      clothes: {
        id: `demo-cloth-${index + 1}-${pieceIndex + 1}`,
        image_url: '',
        ...piece,
      },
    })),
    profiles: {
      username: creator.username,
      avatar_url: creator.avatar_url,
    },
  }
})

export function demoFeedFor(filter) {
  if (filter === 'trending') return [...demoOutfits].sort((a, b) => b.likes_count - a.likes_count)
  if (filter === 'following') return demoOutfits.filter((_, index) => index % 2 === 0)
  return demoOutfits
}
