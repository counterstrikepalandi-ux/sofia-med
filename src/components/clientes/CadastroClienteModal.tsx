import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cadastrarCliente } from "@/utils/api";
import { useAuthStore } from "@/store/useAuthStore";
import { Check, UserPlus } from "lucide-react";
import { toast } from "sonner";

interface NovoClienteForm {
  nome: string;
  idade: string;
  genero: string;
  telefone: string;
  email: string;
  cep: string;
  cpf: string;
  estado: string;
  cidade: string;
  rua: string;
  bairro: string;
  numero: string;
}

interface CadastroClienteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClienteCadastrado?: (cliente: any) => void;
}

/* Validators and Formatters */
const obrigatorios: (keyof NovoClienteForm)[] = ["nome", "telefone", "cep"];
const soNumeros = (v: string) => v.replace(/\D/g, "");

const formatTelefone = (v: string) => {
  const nums = soNumeros(v).slice(0, 11);
  if (nums.length <= 2) return `(${nums}`;
  if (nums.length <= 7) return `(${nums.slice(0, 2)}) ${nums.slice(2)}`;
  return `(${nums.slice(0, 2)}) ${nums.slice(2, 7)}${nums.length > 7 ? "-" : ""}${nums.slice(7)}`;
};

const formatCep = (v: string) => {
  const nums = soNumeros(v).slice(0, 8);
  return nums.length > 5 ? `${nums.slice(0, 5)}-${nums.slice(5)}` : nums;
};

const formatCpf = (v: string) => {
  const nums = soNumeros(v).slice(0, 11);
  return nums.length > 9 ? `${nums.slice(0, 9)}-${nums.slice(9)}` : nums;
};

const telValido = (v: string) => /^\(\d{2}\)\s?\d{4,5}-?\d{4}$/.test(formatTelefone(v));
const cepValido = (v: string) => /^\d{5}-\d{3}$/.test(formatCep(v));
const cpfValido = (v: string) => /^\d{9}-\d{2}$/.test(formatCpf(v));
const emailValido = (v: string) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

const CadastroClienteModal = ({
  isOpen,
  onClose,
  onClienteCadastrado
}: CadastroClienteModalProps) => {
  const { user } = useAuthStore();
  const clinicaId = user?.clinica_id;
  const medicoId = user?.id;

  const [isLoading, setIsLoading] = useState(false);
  const [novo, setNovo] = useState<NovoClienteForm>({
    nome: "", idade: "", genero: "", telefone: "",
    email: "", cep: "", cpf: "", estado: "", cidade: "",
    rua: "", bairro: "", numero: ""
  });
  const [erros, setErros] = useState<Record<keyof NovoClienteForm, string>>(
    Object.keys(novo).reduce((acc, k) => ({ ...acc, [k as keyof NovoClienteForm]: "" }), {}) as Record<keyof NovoClienteForm, string>
  );

  // Reset on close
  useEffect(() => {
    if (!isOpen) {
      setNovo({
        nome: "", idade: "", genero: "", telefone: "",
        email: "", cep: "", cpf: "", estado: "", cidade: "",
        rua: "", bairro: "", numero: ""
      });
      setErros(Object.fromEntries(Object.keys(erros).map(k => [k, ""])) as typeof erros);
    }
  }, [isOpen]);

  // Preencher por CEP
  useEffect(() => {
    const cepNums = soNumeros(novo.cep);
    if (cepNums.length === 8) {
      fetch(`https://viacep.com.br/ws/${cepNums}/json/`)
        .then((r) => r.json())
        .then((data) => {
          if (!data.erro) {
            setNovo((prev) => ({
              ...prev,
              rua: prev.rua || data.logradouro || "",
              bairro: prev.bairro || data.bairro || "",
              cidade: prev.cidade || data.localidade || "",
              estado: prev.estado || data.uf || "",
            }));
          }
        })
        .catch(() => { });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [novo.cep]);

  // Field validation
  const defineErro = (campo: keyof NovoClienteForm, mensagem = "") =>
    setErros((e) => ({ ...e, [campo]: mensagem }));

  const validar = (campo: keyof NovoClienteForm, v: string) => {
    if (obrigatorios.includes(campo) && !v.trim()) {
      defineErro(campo, "Obrigatório");
      return;
    }
    switch (campo) {
      case "telefone":
        defineErro(campo, telValido(v) ? "" : "Telefone inválido");
        break;
      case "cep":
        defineErro(campo, cepValido(v) ? "" : "CEP inválido");
        break;
      case "email":
        defineErro(campo, emailValido(v) ? "" : "E‑mail inválido");
        break;
      case "cpf":
        defineErro(campo, !v || cpfValido(v) ? "" : "CPF inválido");
        break;
      default:
        defineErro(campo, "");
    }
  };

  const onChange = (campo: keyof NovoClienteForm, raw: string) => {
    let valor = raw;
    if (campo === "telefone") valor = formatTelefone(raw);
    if (campo === "cep") valor = formatCep(raw);
    if (campo === "cpf") valor = formatCpf(raw);
    setNovo((n) => ({ ...n, [campo]: valor }));
    validar(campo, valor);
  };

  const formularioValido = () =>
    obrigatorios.every((c) => novo[c].trim()) && Object.values(erros).every((e) => !e);

  const handleSalvarPaciente = async () => {
    if (!clinicaId || !medicoId) return;
    setIsLoading(true);
    
    try {
      const payload = {
        nome: novo.nome,
        idade: parseInt(novo.idade, 10) || null,
        genero: novo.genero,
        telefone: soNumeros(novo.telefone),
        email: novo.email,
        cep: soNumeros(novo.cep),
        cpf: soNumeros(novo.cpf) || null,
        estado: novo.estado,
        cidade: novo.cidade,
        endereco: `${novo.rua}, ${novo.bairro}, ${novo.numero}`,
        clinica_id: clinicaId,
        medico_id: medicoId,
        status: "ativo",
      };
      
      const { data } = await cadastrarCliente(payload);
      
      toast.success("Paciente cadastrado com sucesso!");
      
      if (onClienteCadastrado) {
        onClienteCadastrado(data);
      }
      
      onClose();
    } catch (error) {
      console.error("Erro ao cadastrar paciente:", error);
      toast.error("Erro ao cadastrar paciente. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="sm:max-w-[500px] bg-gradient-to-br from-blue-50 to-white dark:from-gray-800 dark:to-gray-900 border border-blue-200 dark:border-gray-700 rounded-2xl shadow-xl px-0 py-0"
      >
        {/* Header Cadastro */}
        <div className="flex items-center gap-2 px-8 pt-7 pb-2">
          <UserPlus className="text-[#1EAEDB]" size={22} />
          <h3 className="font-bold text-lg text-gray-800 dark:text-gray-200 ml-2">
            Novo paciente
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-2 px-8 pt-3 pb-4">
          {/* Nome */}
          <div className="col-span-2 grid gap-1">
            <Label>Nome *</Label>
            <Input
              className={`rounded-xl bg-white dark:bg-gray-700 border border-blue-200 dark:border-gray-600 h-10 text-gray-800 dark:text-gray-200 placeholder-[#8E9196] ${erros.nome && "border-red-400"}`}
              value={novo.nome}
              onChange={(e) => onChange("nome", e.target.value)}
              placeholder="Nome completo"
            />
            {erros.nome && <span className="text-xs text-red-500">{erros.nome}</span>}
          </div>
          {/* Idade */}
          <div className="grid gap-1">
            <Label>Idade</Label>
            <Input
              type="number"
              className="rounded-xl bg-white dark:bg-gray-700 border border-blue-200 dark:border-gray-600 h-10"
              value={novo.idade}
              onChange={(e) => onChange("idade", e.target.value)}
              placeholder="Idade"
            />
          </div>
          {/* Gênero */}
          <div className="grid gap-1">
            <Label>Gênero</Label>
            <select
              className="rounded-xl bg-white dark:bg-gray-700 border border-blue-200 dark:border-gray-600 h-10 text-gray-800 dark:text-gray-200 mt-1"
              value={novo.genero}
              onChange={(e) => onChange("genero", e.target.value)}
            >
              <option value="">Selecione...</option>
              <option value="homem">Homem</option>
              <option value="mulher">Mulher</option>
              <option value="nao_dizer">Prefiro não dizer</option>
            </select>
          </div>
          {/* Telefone */}
          <div className="grid gap-1 col-span-1">
            <Label>Telefone *</Label>
            <Input
              placeholder="(12) 98888-5566"
              className={`rounded-xl bg-white dark:bg-gray-700 border border-blue-200 dark:border-gray-600 h-10 ${erros.telefone && "border-red-400"}`}
              value={novo.telefone}
              onChange={(e) => onChange("telefone", e.target.value)}
            />
            {erros.telefone && <span className="text-xs text-red-500">{erros.telefone}</span>}
          </div>
          {/* CPF */}
          <div className="grid gap-1">
            <Label>CPF</Label>
            <Input
              placeholder="123456789-09"
              className="rounded-xl bg-white dark:bg-gray-700 border border-blue-200 dark:border-gray-600 h-10"
              value={novo.cpf}
              onChange={(e) => onChange("cpf", e.target.value)}
            />
            {erros.cpf && <span className="text-xs text-red-500">{erros.cpf}</span>}
          </div>
          {/* Email */}
          <div className="grid gap-1">
            <Label>E-mail</Label>
            <Input
              type="email"
              className="rounded-xl bg-white dark:bg-gray-700 border border-blue-200 dark:border-gray-600 h-10"
              value={novo.email}
              onChange={(e) => onChange("email", e.target.value)}
              placeholder="email@exemplo.com"
            />
            {erros.email && <span className="text-xs text-red-500">{erros.email}</span>}
          </div>
          {/* CEP */}
          <div className="grid gap-1">
            <Label>CEP *</Label>
            <Input
              maxLength={9}
              placeholder="11658-161"
              className={`rounded-xl bg-white dark:bg-gray-700 border border-blue-200 dark:border-gray-600 h-10 ${erros.cep && "border-red-400"}`}
              value={novo.cep}
              onChange={(e) => onChange("cep", e.target.value)}
            />
            {erros.cep && <span className="text-xs text-red-500">{erros.cep}</span>}
          </div>
          {/* Estado */}
          <div className="grid gap-1">
            <Label>Estado</Label>
            <Input
              className="rounded-xl bg-white dark:bg-gray-700 border border-blue-200 dark:border-gray-600 h-10"
              value={novo.estado}
              onChange={(e) => onChange("estado", e.target.value)}
              placeholder="UF"
            />
          </div>
          {/* Cidade */}
          <div className="grid gap-1">
            <Label>Cidade</Label>
            <Input
              className="rounded-xl bg-white dark:bg-gray-700 border border-blue-200 dark:border-gray-600 h-10"
              value={novo.cidade}
              onChange={(e) => onChange("cidade", e.target.value)}
              placeholder="Cidade"
            />
          </div>
          {/* Rua, Bairro, Número ocupando colunas */}
          <div className="grid col-span-2 gap-1">
            <Label>Rua</Label>
            <Input
              className="rounded-xl bg-white dark:bg-gray-700 border border-blue-200 dark:border-gray-600 h-10"
              value={novo.rua}
              onChange={(e) => onChange("rua", e.target.value)}
              placeholder="Rua"
            />
          </div>
          <div className="grid gap-1">
            <Label>Bairro</Label>
            <Input
              className="rounded-xl bg-white dark:bg-gray-700 border border-blue-200 dark:border-gray-600 h-10"
              value={novo.bairro}
              onChange={(e) => onChange("bairro", e.target.value)}
              placeholder="Bairro"
            />
          </div>
          <div className="grid gap-1">
            <Label>Número</Label>
            <Input
              className="rounded-xl bg-white dark:bg-gray-700 border border-blue-200 dark:border-gray-600 h-10"
              value={novo.numero}
              onChange={(e) => onChange("numero", e.target.value)}
              placeholder="Nº"
            />
          </div>
        </div>
        <DialogFooter className="border-t border-[#E9F3FB] pt-4 mt-0 px-8 pb-5 flex justify-end gap-2 bg-transparent rounded-b-2xl">
          <Button
            variant="outline"
            className="flex-1 rounded-xl border-blue-200 dark:border-gray-600 hover:bg-[#E9F3FB]"
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            className="flex-1 rounded-xl bg-[#1EAEDB] text-white font-semibold hover:bg-[#1491be] transition"
            disabled={!formularioValido() || isLoading}
            onClick={handleSalvarPaciente}
          >
            {isLoading ? (
              <span className="flex items-center">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Salvando...
              </span>
            ) : (
              <>
                <Check size={18} className="mr-1" />
                Salvar paciente
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CadastroClienteModal;
