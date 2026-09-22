// import { Masker, Validator } from 'mask-validation-br'

// export function validatorCPF(cpf: string) {
//   if (Validator.cpf(cpf)) {
//     return Masker.cpf(cpf)
//   }
//   throw new Error('CPF invalido')
// }


import { Masker, Validator } from 'mask-validation-br'
import { cpf } from 'cpf-cnpj-validator';

export function validatorCPF(cpf: string) {
  return Validator.cpf(cpf)
}

export function maskerCPF(cpf: string) {
  return Masker.cpf(cpf)
}

export function generateCPF() {
  const numberCpf = cpf.generate();
  return maskerCPF(numberCpf);
}

export function unmaskCPF(cpf: string) {
  return cpf.replace(/\D/g, '')
}
