// /** biome-ignore-all lint/suspicious/noConsole: <explanation> */
// import api from 'brasilapi-js'
// import { Masker, Validator } from 'mask-validation-br'

// export function validatorCNPJ(cnpj: string) {
//   if (Validator.cnpj(cnpj)) {
//     const result = obterInfoCNPJ(cnpj)
//     return result
//   }

//   throw new Error('CNPJ inválido')
// }

// export async function obterInfoCNPJ(cnpj: string) {
//   const response = await api.cnpj.getBy(cnpj)
//   const data = response.data

//   const empresa = {
//     nome: data.razao_social,
//     nome_fantasia: data.nome_fantasia,
//     telefone: data.ddd_telefone_1,
//     telefone2: data.ddd_telefone_2,
//     situacao: data.descricao_situacao_cadastral,
//     codigo_matriz: data.identificador_matriz_filial,
//     endereco: {
//       logadouro: data.logradouro,
//       numero: data.numero,
//       complemento: data.complemento,
//       cep: data.cep,
//       municipio: data.municipio,
//       uf: data.uf
//     }
//   }
// }

// //CPNJTeste("00360305000104")
// //CPNJTeste("26549678000111")

// export function maskCNPJ(cnpj: string) {
//   return Masker.cnpj(cnpj)
// }




/** biome-ignore-all lint/suspicious/noConsole: <explanation> */
import api from 'brasilapi-js'
import { Masker, Validator } from 'mask-validation-br'
import { randomInt } from 'crypto'

export function validatorCNPJ(cnpj: string) {
  return Validator.cnpj(cnpj)
}

export async function obterInfoCNPJ(cnpj: string) {
  const response = await api.cnpj.getBy(cnpj)
  const data = response.data

  const empresa = {
    nome: data.razao_social ?? "Incompleto",
    nome_fantasia: data.nome_fantasia ?? "Incompleto",
    telefone: data.ddd_telefone_1 ?? "Incompleto",
    telefone2: data.ddd_telefone_2 ?? "Incompleto",
    situacao: data.descricao_situacao_cadastral ?? "Incompleto",
    codigo_matriz: data.identificador_matriz_filial ?? "Incompleto",

    endereco: {
      logradouro: data.logradouro ?? "Incompleto",
      numero: data.numero ?? "Incompleto",
      complemento: data.complemento ?? "Incompleto",
      cep: String(data.cep) ?? "Incompleto",
      municipio: data.municipio ?? "Incompleto",
      uf: data.uf ?? "Incompleto",
      bairro: data.bairro ?? "Incompleto"
    }
  }
  return empresa
}

//CPNJTeste("00360305000104")
//CPNJTeste("26549678000111")

export function maskCNPJ(cnpj: string) {
  return Masker.cnpj(cnpj)
}

export const cnpjList = [
  "06.990.590/0001-23",
  "08.057.063/0001-96",
  "17.126.332/0001-10",
  "25.012.398/0001-07",
  "26.549.678/0001-11",
  "08.573.862/0001-15",
  "10.573.521/0001-91",
  "03.361.252/0001-34",
  "00.857.492/0001-36",
  "45.831.325/0001-54",
  "43.999.424/0001-14",
  "06.088.593/0001-76",
  "13.347.016/0001-17",
  "02.677.463/0001-18",
  "01.166.372/0001-55",
  "01.516.914/0001-72",
  "07.275.920/0001-61",
  "00.280.273/0001-37",
  "18.236.120/0001-58",
  "30.680.829/0001-43",
  "62.169.875/0001-79",
  "22.896.431/0001-10",
  "01.248.915/0001-83",
  "15.436.940/0001-03",
  "35.635.824/0001-12",
  "54.289.446/0001-07",
  "61.582.571/0001-49",
  "17.783.890/0001-58",
  "21.316.271/0001-20",
  "01.192.333/0001-22",
  "08.965.001/0001-82",
  "45.865.920/0001-00",
  "11.137.051/0001-86",
  "71.673.990/0001-77",
  "11.137.051/0001-86",
]

export function generateCNPJ() {
  return cnpjList[randomInt(0, cnpjList.length - 1)]
}

