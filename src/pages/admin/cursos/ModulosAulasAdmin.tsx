import { useState, type ButtonHTMLAttributes, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown, ArrowUp, Clock, Eye, FileText, FolderPlus, Layers, Loader2, Monitor,
  Pencil, PlayCircle, Plus, Trash2, Video, Youtube,
} from "lucide-react";
import { toast } from "sonner";
import { cursosApi, type Aula, type Modulo } from "@/api/cursos";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useConfirmDialog } from "@/hooks/use-confirm-dialog";
import { getUploadUrl } from "@/lib/axios";
import { agruparAulasPorModulo, TITULO_SEM_MODULO } from "@/lib/modulos-curso";
import { NovaAulaDialog } from "./NovaAulaDialog";

function isYoutubeUrl(url?: string) {
  if (!url) return false;
  return url.includes("youtube.com") || url.includes("youtu.be");
}

const mensagemErro = (err: any, padrao: string) => err?.response?.data?.message || padrao;

interface Props {
  cursoId: string;
  modulos: Modulo[];
  aulas: Aula[];
  onPreview: (aula: Aula) => void;
}

export function ModulosAulasAdmin({ cursoId, modulos, aulas, onPreview }: Props) {
  const queryClient = useQueryClient();
  const { confirm, ConfirmDialog } = useConfirmDialog();
  // undefined = fechado; null = aula sem módulo.
  const [novaAulaEm, setNovaAulaEm] = useState<Modulo | null | undefined>(undefined);
  const [editarModulo, setEditarModulo] = useState<Modulo | "novo" | null>(null);

  const atualizar = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-curso", cursoId] });
    queryClient.invalidateQueries({ queryKey: ["admin-cursos"] });
    queryClient.invalidateQueries({ queryKey: ["gestor-cursos"] });
  };

  const removerAula = useMutation({
    mutationFn: (aulaId: string) => cursosApi.removeAula(cursoId, aulaId),
    onSuccess: () => { atualizar(); toast.success("Aula removida com sucesso!"); },
    onError: (err) => toast.error(mensagemErro(err, "Erro ao remover aula")),
  });

  const moverAula = useMutation({
    mutationFn: ({ aulaId, moduloId }: { aulaId: string; moduloId: string | null }) =>
      cursosApi.moverAulaModulo(cursoId, aulaId, moduloId),
    onSuccess: () => { atualizar(); toast.success("Aula movida."); },
    onError: (err) => toast.error(mensagemErro(err, "Erro ao mover aula")),
  });

  const moverModulo = useMutation({
    mutationFn: ({ moduloId, mover }: { moduloId: string; mover: "CIMA" | "BAIXO" }) =>
      cursosApi.updateModulo(cursoId, moduloId, { mover }),
    onSuccess: atualizar,
    onError: (err) => toast.error(mensagemErro(err, "Erro ao reordenar módulo")),
  });

  const removerModulo = useMutation({
    mutationFn: (moduloId: string) => cursosApi.deleteModulo(cursoId, moduloId),
    onSuccess: () => { atualizar(); toast.success("Módulo removido. As aulas ficaram sem módulo."); },
    onError: (err) => toast.error(mensagemErro(err, "Erro ao remover módulo")),
  });

  const grupos = agruparAulasPorModulo(modulos, aulas, { incluirVazios: true });
  const modulosOrdenados = grupos.flatMap((g) => (g.modulo ? [g.modulo] : []));
  let numero = 0;

  return (
    <div className="mt-6 bg-white dark:bg-[#111113] rounded-2xl border border-gray-100 dark:border-white/[0.06] overflow-hidden">
      <div className="p-5 border-b border-gray-100 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <Layers size={20} />
            Módulos e aulas
          </h2>
          <p className="text-xs text-gray-500 dark:text-zinc-500 mt-0.5">
            {modulos.length} {modulos.length === 1 ? "módulo" : "módulos"} · {aulas.length} {aulas.length === 1 ? "aula" : "aulas"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditarModulo("novo")} className="border-gray-200 dark:border-white/[0.08] dark:bg-transparent dark:text-white">
            <FolderPlus size={14} className="mr-1" />Novo módulo
          </Button>
          <Button size="sm" className="bg-emerald-500 hover:bg-emerald-600 text-white" onClick={() => setNovaAulaEm(modulosOrdenados.at(-1) ?? null)}>
            <Plus size={14} className="mr-1" />Adicionar aula
          </Button>
        </div>
      </div>

      {grupos.length === 0 ? (
        <div className="p-8 text-center text-gray-500 dark:text-zinc-500">
          <Layers size={40} className="mx-auto mb-3 opacity-30" />
          <p>Ainda não há módulos nem aulas.</p>
          <p className="text-xs mt-1">Crie um módulo (por exemplo, «Introdução») e adicione-lhe aulas.</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-100 dark:divide-white/[0.06]">
          {grupos.map(({ modulo, aulas: aulasDoGrupo }) => {
            const idx = modulo ? modulosOrdenados.findIndex((m) => m.id === modulo.id) : -1;
            return (
              <section key={modulo?.id ?? "sem-modulo"}>
                <header className="px-5 py-3 bg-gray-50/80 dark:bg-white/[0.03] flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                      {modulo ? `Módulo ${idx + 1}` : "Sem módulo"}
                    </p>
                    <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                      {modulo?.titulo ?? TITULO_SEM_MODULO}
                    </h3>
                    {modulo?.descricao && (
                      <p className="text-xs text-gray-500 dark:text-zinc-500 mt-0.5">{modulo.descricao}</p>
                    )}
                  </div>
                  <span className="text-xs text-gray-500 dark:text-zinc-500">
                    {aulasDoGrupo.length} {aulasDoGrupo.length === 1 ? "aula" : "aulas"}
                  </span>
                  <div className="flex items-center gap-1">
                    {modulo && (
                      <>
                        <IconeBotao rotulo="Subir módulo" disabled={idx === 0 || moverModulo.isPending}
                          onClick={() => moverModulo.mutate({ moduloId: modulo.id, mover: "CIMA" })}>
                          <ArrowUp size={14} />
                        </IconeBotao>
                        <IconeBotao rotulo="Descer módulo" disabled={idx === modulosOrdenados.length - 1 || moverModulo.isPending}
                          onClick={() => moverModulo.mutate({ moduloId: modulo.id, mover: "BAIXO" })}>
                          <ArrowDown size={14} />
                        </IconeBotao>
                        <IconeBotao rotulo="Editar módulo" onClick={() => setEditarModulo(modulo)}>
                          <Pencil size={14} />
                        </IconeBotao>
                        <IconeBotao rotulo="Remover módulo" perigo disabled={removerModulo.isPending}
                          onClick={async () => {
                            const ok = await confirm(
                              `Remover o módulo "${modulo.titulo}"? As aulas não são apagadas: ficam em "${TITULO_SEM_MODULO}".`
                            );
                            if (ok) removerModulo.mutate(modulo.id);
                          }}>
                          <Trash2 size={14} />
                        </IconeBotao>
                      </>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => setNovaAulaEm(modulo)} className="h-8 text-emerald-600 dark:text-emerald-400 hover:text-emerald-700">
                      <Plus size={14} className="mr-1" />Aula
                    </Button>
                  </div>
                </header>

                {aulasDoGrupo.length === 0 ? (
                  <p className="px-5 py-4 text-sm text-gray-400 dark:text-zinc-600">
                    Módulo vazio. Adicione uma aula ou mova uma aula existente para aqui.
                  </p>
                ) : (
                  <div className="divide-y divide-gray-50 dark:divide-white/[0.05]">
                    {aulasDoGrupo.map((aula) => {
                      numero += 1;
                      return (
                        <LinhaAula
                          key={aula.id}
                          aula={aula}
                          numero={numero}
                          modulos={modulosOrdenados}
                          aMover={moverAula.isPending && moverAula.variables?.aulaId === aula.id}
                          aRemover={removerAula.isPending && removerAula.variables === aula.id}
                          onPreview={() => onPreview(aula)}
                          onMover={(moduloId) => moverAula.mutate({ aulaId: aula.id, moduloId })}
                          onRemover={async () => {
                            if (await confirm(`Remover a aula "${aula.titulo}"?`)) removerAula.mutate(aula.id);
                          }}
                        />
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <NovaAulaDialog
        cursoId={cursoId}
        totalAulas={aulas.length}
        modulo={novaAulaEm ?? null}
        open={novaAulaEm !== undefined}
        onOpenChange={(aberto) => { if (!aberto) setNovaAulaEm(undefined); }}
      />
      <ModuloDialog
        cursoId={cursoId}
        modulo={editarModulo === "novo" ? null : editarModulo}
        open={editarModulo !== null}
        onOpenChange={(aberto) => { if (!aberto) setEditarModulo(null); }}
        onGuardado={atualizar}
      />
      <ConfirmDialog />
    </div>
  );
}

function IconeBotao({ rotulo, perigo, children, ...props }: { rotulo: string; perigo?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      title={rotulo}
      aria-label={rotulo}
      className={`p-1.5 rounded-lg transition-colors disabled:opacity-30 disabled:pointer-events-none ${
        perigo
          ? "text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"
          : "text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-white/[0.06]"
      }`}
      {...props}
    >
      {children}
    </button>
  );
}

interface LinhaAulaProps {
  aula: Aula;
  numero: number;
  modulos: Modulo[];
  aMover: boolean;
  aRemover: boolean;
  onPreview: () => void;
  onMover: (moduloId: string | null) => void;
  onRemover: () => void;
}

function LinhaAula({ aula, numero, modulos, aMover, aRemover, onPreview, onMover, onRemover }: LinhaAulaProps) {
  const moduloAtual = aula.moduloId && modulos.some((m) => m.id === aula.moduloId) ? aula.moduloId : "";

  return (
    <div className="p-4 pl-5 flex flex-wrap sm:flex-nowrap items-center gap-4 hover:bg-gray-50 dark:hover:bg-white/[0.03] group">
      <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-white/[0.06] flex items-center justify-center shrink-0">
        {aula.tipo === "VIDEO" && isYoutubeUrl(aula.videoUrl) && <Youtube size={18} className="text-red-500" />}
        {aula.tipo === "VIDEO" && !isYoutubeUrl(aula.videoUrl) && <Video size={18} className="text-emerald-500" />}
        {aula.tipo === "PDF" && <FileText size={18} className="text-blue-500" />}
        {aula.tipo === "QUIZ" && <FileText size={18} className="text-amber-500" />}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400 dark:text-zinc-600 w-5">{numero}.</span>
          <p className="font-medium text-gray-900 dark:text-white truncate">{aula.titulo}</p>
          {aula.gratuito && (
            <span className="px-2 py-0.5 text-xs bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full">
              Grátis
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 dark:text-zinc-500">
          {aula.duracao && (
            <span className="flex items-center gap-1"><Clock size={12} />{aula.duracao}</span>
          )}
          <span>{aula.tipo === "VIDEO" ? "Vídeo" : aula.tipo === "PDF" ? "PDF" : "Quiz"}</span>
          {aula.tipo === "VIDEO" && aula.videoUrl && isYoutubeUrl(aula.videoUrl) && (
            <span className="flex items-center gap-1 text-red-500"><Youtube size={12} />YouTube</span>
          )}
          {aula.tipo === "VIDEO" && aula.videoLocal && !isYoutubeUrl(aula.videoUrl) && (
            <span className="flex items-center gap-1 text-emerald-500"><Monitor size={12} />Local</span>
          )}
        </div>
      </div>

      <div className="shrink-0 flex items-center gap-2">
        {modulos.length > 0 && (
          <div className="relative">
            <select
              aria-label="Mover para o módulo"
              value={moduloAtual}
              disabled={aMover}
              onChange={(e) => onMover(e.target.value || null)}
              className="h-8 max-w-[11rem] rounded-lg border border-gray-200 dark:border-white/[0.08] bg-white dark:bg-[#111113] px-2 text-xs text-gray-700 dark:text-zinc-300 disabled:opacity-50"
            >
              {modulos.map((m, i) => (
                <option key={m.id} value={m.id}>Módulo {i + 1}: {m.titulo}</option>
              ))}
              <option value="">{TITULO_SEM_MODULO}</option>
            </select>
            {aMover && <Loader2 size={12} className="absolute -right-4 top-2.5 animate-spin text-gray-400" />}
          </div>
        )}
        {aula.tipo === "VIDEO" && (aula.videoUrl || aula.videoLocal) && (
          <Button size="sm" variant="outline" onClick={onPreview} className="bg-white dark:bg-[#111113] text-gray-900 dark:text-white border-gray-200 dark:border-white/[0.08] hover:bg-gray-50 dark:hover:bg-[#111113] hover:text-gray-900 dark:hover:text-white">
            <PlayCircle size={14} className="mr-1" />Assistir
          </Button>
        )}
        {aula.tipo === "PDF" && aula.pdfUrl && (
          <Button size="sm" variant="outline" onClick={() => {
            const url = aula.pdfUrl!.startsWith("/uploads/") ? getUploadUrl(aula.pdfUrl) : aula.pdfUrl!;
            window.open(url, "_blank");
          }}>
            <Eye size={14} className="mr-1" />Ver PDF
          </Button>
        )}
        <button
          type="button"
          aria-label={`Remover a aula ${aula.titulo}`}
          onClick={onRemover}
          disabled={aRemover}
          className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity disabled:opacity-50"
        >
          {aRemover ? <Loader2 size={14} className="animate-spin text-red-400" /> : <Trash2 size={14} className="text-red-400" />}
        </button>
      </div>
    </div>
  );
}

interface ModuloDialogProps {
  cursoId: string;
  /** null cria um módulo novo. */
  modulo: Modulo | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGuardado: () => void;
}

function ModuloDialog({ cursoId, modulo, open, onOpenChange, onGuardado }: ModuloDialogProps) {
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [tentou, setTentou] = useState(false);
  const [abertoAntes, setAbertoAntes] = useState(false);

  // Repor o formulário cada vez que o diálogo abre.
  if (open !== abertoAntes) {
    setAbertoAntes(open);
    if (open) {
      setTitulo(modulo?.titulo ?? "");
      setDescricao(modulo?.descricao ?? "");
      setTentou(false);
    }
  }

  const guardar = useMutation({
    mutationFn: () => {
      const payload = { titulo: titulo.trim(), descricao: descricao.trim() };
      return modulo ? cursosApi.updateModulo(cursoId, modulo.id, payload) : cursosApi.createModulo(cursoId, payload);
    },
    onSuccess: () => {
      onGuardado();
      toast.success(modulo ? "Módulo atualizado!" : "Módulo criado!");
      onOpenChange(false);
    },
    onError: (err) => toast.error(mensagemErro(err, "Erro ao guardar o módulo")),
  });

  const erroTitulo = tentou && !titulo.trim() ? "Indique o título do módulo." : "";

  const submeter = (e: FormEvent) => {
    e.preventDefault();
    setTentou(true);
    if (titulo.trim()) guardar.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={(aberto) => !guardar.isPending && onOpenChange(aberto)}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-3xl border-gray-100 bg-white text-gray-900 dark:border-white/[0.06] dark:bg-[#111113] dark:text-zinc-100">
        <DialogHeader className="text-left">
          <DialogTitle className="text-lg font-bold text-gray-900 dark:text-white">
            {modulo ? "Editar módulo" : "Novo módulo"}
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500 dark:text-zinc-400">
            Os módulos organizam as aulas do curso em partes.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submeter} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="modulo-titulo" className="text-sm font-medium text-gray-800 dark:text-zinc-100">Título</Label>
            <Input
              id="modulo-titulo"
              autoFocus
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex.: Introdução"
              aria-invalid={!!erroTitulo}
              className="rounded-xl border-gray-200 bg-white dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white"
            />
            {erroTitulo && <p className="text-xs text-red-500">{erroTitulo}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="modulo-descricao" className="text-sm font-medium text-gray-800 dark:text-zinc-100">
              Descrição <span className="font-normal text-gray-500 dark:text-zinc-400">(opcional)</span>
            </Label>
            <Input
              id="modulo-descricao"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="O que o aluno aprende neste módulo"
              className="rounded-xl border-gray-200 bg-white dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={guardar.isPending}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-emerald-500 hover:bg-emerald-600 text-white" disabled={guardar.isPending}>
              {guardar.isPending && <Loader2 size={14} className="mr-1 animate-spin" />}
              {modulo ? "Guardar" : "Criar módulo"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
