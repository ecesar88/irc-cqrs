// /** biome-ignore-all lint/suspicious/noConsole: <explanation> */
// import api from 'brasilapi-js'
// import { Validator, Masker } from 'mask-validation-br'

// export function validatorCEP(cep: string) {
//   if (Validator.cep(cep)) {
//     return searchCEP(cep)
//   }
//   throw new Error('CEP inválido')
// }

// export async function searchCEP(cep: string) {
//   const response = await api.cep.getBy(cep)
//   return response.data
// }

// //CEP("28051250")

// export function maskCEP(cep: string) {
//   return Masker.cep(cep)
// }



/** biome-ignore-all lint/suspicious/noConsole: <explanation> */
import api from 'brasilapi-js'
import axios from "axios"
import { Validator, Masker } from 'mask-validation-br'
import { randomInt } from 'node:crypto'

export function validatorCEP(cep: string) {
  if (Validator.cep(cep)) {
    return searchCEP(cep)
  }
  throw new Error('CEP inválido')
}

export async function searchCEP(cep: string) {
  try {
    // 1️⃣ Tentativa principal
    const response = await api.cep.getBy(cep);
    return response.data;

  } catch (error: any) {

    // 2️⃣ Se der erro (timeout, 5xx, etc), tenta ViaCEP
    try {
      const viaCepResponse = await axios.get(
        `https://viacep.com.br/ws/${cep}/json/`,
        { timeout: 5000 }
      );

      if (viaCepResponse.data?.erro) {
        throw new Error("ViaCEP retornou erro");
      }

      return viaCepResponse.data;

    } catch {
      // 3️⃣ Último fallback — CEP fixo
      const fallback = await api.cep.getBy("28180000");
      return fallback.data;
    }
  }
}

//CEP("28051250")

export function maskCEP(cep: string) {
  return Masker.cep(cep)
}

export const AddressName = [
  'Apartamento',
  'Casa',
  'Condomínio',
  'Chácara',
  'Sítio',
  'Fazenda',
  'Flat',
  'Loft',
  'Quitinete',
  'Sobrado',
  'Casa de Praia',
  'Casa de Campo',
  'Pousada',
  'Hotel',
  'Resort',
  'Vila',
  'Bangalô',
  'Estância',
  'Rancho',
  'Moradia',
  'Residência'
]

export async function generateCEP() {
  const randomNumber = randomInt(0, 24)
  const cep = cepsBrasil[randomNumber]

  const response = await searchCEP(cep)

  return {
    name: AddressName[randomInt(0, AddressName.length - 1)],
    city: response.city ?? 'Cidade Exemplo',
    state: response.state ?? 'EX',
    street: response.street ?? 'Rua Exemplo',
    neighborhood: response.neighborhood ?? 'Bairro Exemplo',
    zipCode: maskCEP(cep),
    number: randomInt(1, 9999).toString(),
    complement: 'Generated address',
    country: 'Brasil'
  }
}


const cepsBrasil = [
  "69900001",
  "69005000",
  "29010001",
  "60025000",
  "70040010",
  "29010001",
  "74003010",
  "65010000",
  "78005000",
  "79002001",
  "30130010",
  "66010000",
  "58013000",
  "80010000",
  "50010000",
  "20010000",
  "59025000",
  "90010000",
  "76801000",
  "69301000",
  "88010000",
  "01001000",
  "49010000",
  "77001016",
  "83602132"
];
