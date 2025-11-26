import React, { useState, useEffect } from "react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getClientesPorClinica, cadastrarCliente, getConsultasConfirmadasPorMedico } from "@/utils/api";
import { useAuthStore } from "@/store/useAuthStore";
import { Calendar, UserPlus, Search, ChevronLeft, Check } from "lucide-react";

const toLocalIso = (d: Date) => format(d, "yyyy-MM-dd'T'HH:mm:ss");

/* Types */
interface TimeSlot {
  id?: number;
  inicio: Date;
  fim: Date;
  disponivel?: boolean;
  paciente?: string;
  isBlocked?: boolean;
}

interface Cliente {
  id: number;
  nome: string;
  idade: number;
  status: string;
  telefone?: string;
  email?: string;
  genero?: string;
  endereco?: string;
  cidade?: string;
  estado?: string;
  cep?: string;
  cpf?: string;
}

interface ScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: Date;
  selectedSlot: TimeSlot | null;
  isLoading: boolean;
  onAgendado: (
    pacienteId: number,
    slot: TimeSlot,
    diasRet: number,
    observ: string
  ) => Promise<void> | void;
}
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

/* Main component */
const ScheduleModal = ({
  isOpen,
  onClose,
  selectedDate,
  selectedSlot,
  isLoading,
  onAgendado,
}: ScheduleModalProps) => {
  const { user } = useAuthStore();
  const clinicaId = user?.clinica_id;
  const medicoId = user?.id;

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [clienteSel, setClienteSel] = useState<Cliente | null>(null);
  const [mostrarCadastro, setMostrarCadastro] = useState(false);
  const [selecionandoPaciente, setSelecionandoPaciente] = useState(true);
  const [diasRetorno, setDiasRetorno] = useState(30);
  const [duracaoMin, setDuracaoMin] = useState(selectedSlot ? (selectedSlot.fim.getTime() - selectedSlot.inicio.getTime()) / 60000 : 30);
  const [obs, setObs] = useState("");
  const [filtro, setFiltro] = useState("");
  const [novo, setNovo] = useState<NovoClienteForm>({
    nome: "", idade: "", genero: "", telefone: "",
    email: "", cep: "", cpf: "", estado: "", cidade: "",
    rua: "", bairro: "", numero: ""
  });
  const [erros, setErros] = useState<Record<keyof NovoClienteForm, string>>(
    Object.keys(novo).reduce((acc, k) => ({ ...acc, [k as keyof NovoClienteForm]: "" }), {}) as Record<keyof NovoClienteForm, string>
  );

  // Load clientes
  useEffect(() => {
    if (isOpen && clinicaId) {
      getClientesPorClinica(clinicaId)
        .then((res) => setClientes(res.data))
        .catch((err) => console.error("Erro ao buscar clientes:", err));
    }
  }, [isOpen, clinicaId]);

  // Reset on close
  useEffect(() => {
    if (!isOpen) {
      setSelecionandoPaciente(true);
      setClienteSel(null);
      setMostrarCadastro(false);
      setDiasRetorno(30);
      setObs("");
      setFiltro("");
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

  // Handlers
  const calcFim = (inicio: Date, minutos: number) =>
    new Date(inicio.getTime() + minutos * 60000);

  const handleAgendar = async () => {
    if (!selectedSlot || !clienteSel || !medicoId) return;

    try {
      // Verifica se o paciente já tem consulta com o mesmo médico
      const { data: consultasExistentes } = await getConsultasConfirmadasPorMedico(clienteSel.id, medicoId);

      if (consultasExistentes.length > 0) {
        const consulta = consultasExistentes[0];
        const data = new Date(consulta.data_hora_inicio);
        const confirm = window.confirm(
          `⚠️ O paciente "${clienteSel.nome}" já possui uma consulta confirmada com este médico para o dia ${data.toLocaleDateString()} às ${data.toLocaleTimeString()}.\n\nDeseja continuar e marcar uma consulta duplicada?`
        );

        if (!confirm) return;
      }

      // Continua com a marcação se o usuário confirmar
      /* Quem grava agora é o callback vindo da página  */
      const slotFinal: TimeSlot = {
        ...selectedSlot!,
        fim: calcFim(selectedSlot!.inicio, duracaoMin)
      };

      await onAgendado(
        clienteSel.id,
        slotFinal,             // agora 08:00-09:00, 08:00-09:30 etc.
        diasRetorno,
        obs
      );
      onClose();

    } catch (error) {
      console.error("Erro ao marcar consulta:", error);
      alert("Erro ao marcar consulta. Tente novamente.");
    }
  };

  const handleSalvarPaciente = async () => {
    if (!clinicaId || !medicoId) return;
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
    setClientes((prev) => [...prev, data]);
    setClienteSel(data);
    setMostrarCadastro(false);
  };

  const filtrados =
    filtro
      ? clientes.filter((c) => c.nome.toLowerCase().includes(filtro.toLowerCase()))
      : clientes;

  // Design
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="sm:max-w-[500px] bg-gradient-to-br from-blue-50 to-white dark:from-gray-800 dark:to-gray-900 border border-blue-200 dark:border-gray-700 rounded-2xl shadow-xl px-0 py-0"
      >
        {mostrarCadastro ? (
          <>
            {/* Header Cadastro: só icone + texto, sem dados da consulta */}
            <div className="flex items-center gap-2 px-8 pt-7 pb-2">
              <Button
                variant="ghost"
                size="icon"
                className="rounded-lg text-[#1EAEDB] border border-[#CBE7F6] hover:bg-[#E9F3FB]"
                onClick={() => setMostrarCadastro(false)}
              >
                <ChevronLeft size={20} />
              </Button>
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
                  className="rounded-xl bg-[rgb(255, 255, 255) ] border border- #B5D8EA ] h-10"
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
                  className="rounded-xl bg-[rgb(255, 255, 255) ] border border-[ #B5D8EA ] h-10"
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
                  className="rounded-xl bg-white dark:bg-gray-700 border border-[ #B5D8EA] h-10"
                  value={novo.estado}
                  onChange={(e) => onChange("estado", e.target.value)}
                  placeholder="UF"
                />
              </div>
              {/* Cidade */}
              <div className="grid gap-1">
                <Label>Cidade</Label>
                <Input
                  className="rounded-xl bg-white dark:bg-gray-700 border border-[ #B5D8EA] h-10"
                  value={novo.cidade}
                  onChange={(e) => onChange("cidade", e.target.value)}
                  placeholder="Cidade"
                />
              </div>
              {/* Rua, Bairro, Número ocupando colunas */}
              <div className="grid col-span-2 gap-1">
                <Label>Rua</Label>
                <Input
                  className="rounded-xl bg-white dark:bg-gray-700 border border-[ #B5D8EA] h-10"
                  value={novo.rua}
                  onChange={(e) => onChange("rua", e.target.value)}
                  placeholder="Rua"
                />
              </div>
              <div className="grid gap-1">
                <Label>Bairro</Label>
                <Input
                  className="rounded-xl bg-white dark:bg-gray-700 border border-[ #B5D8EA] h-10"
                  value={novo.bairro}
                  onChange={(e) => onChange("bairro", e.target.value)}
                  placeholder="Bairro"
                />
              </div>
              <div className="grid gap-1">
                <Label>Número</Label>
                <Input
                  className="rounded-xl bg-white dark:bg-gray-700 border border-[ #B5D8EA] h-10"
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
                onClick={() => setMostrarCadastro(false)}
              >
                Voltar
              </Button>
              <Button
                className="flex-1 rounded-xl bg-[#1EAEDB] text-white font-semibold hover:bg-[#1491be] transition"
                disabled={!formularioValido()}
                onClick={handleSalvarPaciente}
              >
                <Check size={18} className="mr-1" />
                Salvar paciente
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            {/* Cabeçalho padrão agendamento */}
            <DialogHeader className="px-8 pt-7 pb-2">
              <div className="flex items-center gap-3">
                <Calendar className="text-[#1EAEDB]" size={24} />
                <DialogTitle className="font-bold text-lg text-gray-800 dark:text-gray-200">
                  Agendar Consulta
                </DialogTitle>
              </div>
              {/* Data/Hora Header */}
              <div className="flex items-center gap-2 mt-2 text-gray-700 dark:text-gray-300 font-medium text-base bg-blue-50 dark:bg-gray-700 p-2 rounded-lg">
                {selectedDate && selectedSlot && (
                  <>
                    <span className="flex items-center gap-1">
                      <Calendar size={18} className="opacity-70" />
                      {format(selectedDate, "dd/MM/yyyy")}
                    </span>
                    <span className="mx-1 text-[#b0d6ed]">|</span>
                    <span className="flex items-center gap-1">
                      <ClockIcon />
                      {format(selectedSlot.inicio, "HH:mm")}
                    </span>
                  </>
                )}
              </div>
            </DialogHeader>
            <div className="px-8 py-2">
              {/* Seleção de paciente */}
              {!mostrarCadastro ? (
                selecionandoPaciente ? (
                  <div>
                    <Label className="text-[#183053] text-[15px] font-semibold mb-1">
                      Selecione o paciente
                    </Label>
                    <div className="flex items-center gap-2 mb-3 mt-1">
                      <div className="relative flex-1">
                        <Search size={18} className="absolute left-3 top-2.5 text-[#b0d6ed]" />
                        <Input
                          placeholder="Buscar nome..."
                          value={filtro}
                          onChange={(e) => setFiltro(e.target.value)}
                          className="pl-9 rounded-xl bg-white border border-[ #CBE7F6] h-10 text-[ #25344A] placeholder-[ #b0d6ed] shadow-none focus:ring-1 focus:ring-[ #B5D8EA] outline-none"
                        />
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="rounded-lg text-[#1EAEDB] border border-[#CBE7F6] hover:bg-[#E9F3FB]"
                        onClick={() => setMostrarCadastro(true)}
                        title="Novo paciente"
                      >
                        <UserPlus size={20} />
                      </Button>
                    </div>
                    <div className="max-h-64 overflow-y-auto rounded-xl border border-[#E9F3FB] bg-white/50 py-2 shadow-inner">
                      {filtrados.length > 0 ? (
                        filtrados.map((c) => (
                          <button
                            key={c.id}
                            className="block w-full text-left px-4 py-2 rounded-lg hover:bg-[#E9F3FB] transition text-gray-800 dark:text-gray-200 font-medium"
                            onClick={() => {
                              setClienteSel(c);
                              setSelecionandoPaciente(false);
                            }}
                            type="button"
                          >
                            {c.nome}
                            <span className="ml-2 text-sm text-[#7CA6C0] font-normal">
                              {c.idade ? `${c.idade} anos` : "sem idade"}
                            </span>
                          </button>
                        ))
                      ) : (
                        <div className="py-6 text-center text-[#B0D6ED] text-sm">
                          Nenhum paciente encontrado
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  // Resumo paciente selecionado e dados da consulta
                  <div>
                    <div className="flex items-center justify-center gap-1 text-gray-800 dark:text-gray-200 mb-6">
                      <ChevronLeft
                        className="cursor-pointer text-[#b0d6ed] hover:text-[#1EAEDB] transition"
                        size={18}
                        onClick={() => {
                          setClienteSel(null);
                          setSelecionandoPaciente(true);
                        }}
                      />
                      <span className="ml-1">
                        Paciente: <span className="font-bold">{clienteSel?.nome}</span>
                      </span>
                    </div>
                    <div className="grid gap-4">
                      {/* Dias Retorno */}
                      <div>
                        <Label htmlFor="diasRetorno" className="text-[15px]">Retorno (dias)</Label>
                        <div className="flex items-center gap-3 mt-2">
                          <Input
                            id="diasRetorno"
                            type="number"
                            min={0}
                            max={180}
                            placeholder="Ex: 30"
                            value={diasRetorno}
                            onChange={(e) => setDiasRetorno(Number(e.target.value))}
                            className="w-28 rounded-xl bg-white dark:bg-gray-700 border border-blue-200 dark:border-gray-600 h-10"
                          />
                          <div className="flex gap-2">
                            {[0, 7, 15, 30, 60, 90].map((d) => (
                              <button
                                key={d}
                                type="button"
                                className={`px-2 py-1 rounded 
                                  ${diasRetorno === d
                                    ? "bg-[#1EAEDB] text-white"
                                    : "bg-[#E9F3FB] text-[#1EAEDB]"} 
                                  text-xs font-semibold transition`}
                                onClick={() => setDiasRetorno(d)}
                              >
                                {d === 0 ? "Sem retorno" : `${d}d`}
                              </button>
                            ))}
                          </div>
                        </div>
                        {diasRetorno > 0 && selectedSlot && (
                          <p className="text-xs text-[#7CA6C0] mt-1 italic">
                            Retorno até dia:{" "}
                            {format(calcFim(selectedSlot.inicio, duracaoMin + diasRetorno * 1440), "dd/MM/yyyy")}
                          </p>
                        )}
                      </div>
                      {/* Duração consulta */}
                      <div>
                        <Label htmlFor="duracao" className="text-[15px]">Duração</Label>
                        <select
                          id="duracao"
                          value={duracaoMin}
                          onChange={(e) => setDuracaoMin(Number(e.target.value))}
                          className="block w-full bg-white dark:bg-gray-700 border border-blue-200 dark:border-gray-600 h-10 px-3 rounded-xl text-gray-800 dark:text-gray-200 mt-1"
                        >
                          <option value={30}>30 minutos</option>
                          <option value={60}>60 minutos (1 hora)</option>
                        </select>
                      </div>
                      {/* Observacoes */}
                      <div>
                        <Label className="text-[15px]">Observações</Label>
                        <Input
                          value={obs}
                          onChange={(e) => setObs(e.target.value)}
                          className="bg-white dark:bg-gray-700 border border-blue-200 dark:border-gray-600 rounded-xl h-10"
                          placeholder="Ex: Dor de cabeça"
                        />
                      </div>
                    </div>
                  </div>
                )
              ) : null}
            </div>
            <DialogFooter className="border-t border-[#E9F3FB] pt-4 mt-4 bg-transparent rounded-b-2xl px-6 pb-5 flex justify-end gap-2">
              {selecionandoPaciente ? (
                <Button
                  variant="outline"
                  className="w-full rounded-xl border-[#CBE7F6] hover:bg-[#E9F3FB]"
                  onClick={onClose}
                >
                  Cancelar
                </Button>
              ) : (
                <div className="w-full flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 rounded-xl border-[#CBE7F6] hover:bg-[#E9F3FB]"
                    onClick={() => setSelecionandoPaciente(true)}
                  >
                    Voltar
                  </Button>
                  <Button
                    className="flex-1 rounded-xl border-[#CBE7F6] hover:bg-[#E9F3FB]"
                    onClick={onClose}
                    variant="outline"
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleAgendar}
                    disabled={!clienteSel || isLoading}
                    className="flex-1 rounded-xl bg-[#1EAEDB] text-white font-semibold hover:bg-[#1491be] transition"
                  >
                    {isLoading ? "Agendando..." : "Agendar consulta"}
                  </Button>
                </div>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

// Ícone clock que combina com lucide-react paleta leve
function ClockIcon() {
  return (
    <svg width="18" height="18" stroke="#1EAEDB" fill="none" strokeWidth={2} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" opacity="0.23" stroke="#74bdea" />
      <path d="M12 6v6l4 2" stroke="#1EAEDB" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default ScheduleModal;