import MonthPicker from "@/components/month-picker/month-picker";
import { LancamentosPage } from "@/components/lancamentos/page/lancamentos-page";
import { getUserId } from "@/lib/auth/server";
import type { Grupo } from "@/db/schema";
import {
  buildLancamentoWhere,
  buildOptionSets,
  buildSluggedFilters,
  buildSlugMaps,
  extractLancamentoSearchFilters,
  fetchLancamentoFilterSources,
  getSingleParam,
  mapLancamentosData,
  type ResolvedSearchParams,
} from "@/lib/lancamentos/page-helpers";
import { parsePeriodParam } from "@/lib/utils/period";
import { fetchLancamentos } from "./data";
import { getRecentEstablishmentsAction } from "./actions";
import { fetchUserGrupos } from "@/lib/grupos/access";

type PageSearchParams = Promise<ResolvedSearchParams>;

type PageProps = {
  searchParams?: PageSearchParams;
};

export default async function Page({ searchParams }: PageProps) {
  const userId = await getUserId();
  const resolvedSearchParams = searchParams ? await searchParams : undefined;

  const periodoParamRaw = getSingleParam(resolvedSearchParams, "periodo");
  const grupoIdParam = getSingleParam(resolvedSearchParams, "grupoId");
  
  const { period: selectedPeriod } = parsePeriodParam(periodoParamRaw);

  const searchFilters = extractLancamentoSearchFilters(resolvedSearchParams);

  const filterSources = await fetchLancamentoFilterSources(userId);
  const sluggedFilters = buildSluggedFilters(filterSources);
  const slugMaps = buildSlugMaps(sluggedFilters);

  // Busca grupos do usuário
  const userGrupos = await fetchUserGrupos(userId);
  
  // Define qual grupo mostrar:
  // Se tiver na URL, usa ele. Se não, undefined (mostra todos os grupos do usuário)
  const selectedGrupoId = grupoIdParam;
  const userGroupIds = userGrupos.map((g: Grupo) => g.id);

  const filters = buildLancamentoWhere({
    userId,
    period: selectedPeriod,
    filters: searchFilters,
    slugMaps,
    grupoId: selectedGrupoId ?? undefined,
    userGroupIds,
  });

  const lancamentoRows = await fetchLancamentos(filters);
  const lancamentosData = mapLancamentosData(lancamentoRows);

  const {
    pagadorOptions,
    splitPagadorOptions,
    defaultPagadorId,
    contaOptions,
    cartaoOptions,
    categoriaOptions,
    pagadorFilterOptions,
    categoriaFilterOptions,
    contaCartaoFilterOptions,
  } = buildOptionSets({
    ...sluggedFilters,
    pagadorRows: filterSources.pagadorRows,
  });

  const estabelecimentos = await getRecentEstablishmentsAction();

  return (
    <main className="flex flex-col gap-6">
      <MonthPicker />
      <LancamentosPage
        lancamentos={lancamentosData}
        pagadorOptions={pagadorOptions}
        splitPagadorOptions={splitPagadorOptions}
        defaultPagadorId={defaultPagadorId}
        contaOptions={contaOptions}
        cartaoOptions={cartaoOptions}
        categoriaOptions={categoriaOptions}
        pagadorFilterOptions={pagadorFilterOptions}
        categoriaFilterOptions={categoriaFilterOptions}
        contaCartaoFilterOptions={contaCartaoFilterOptions}
        selectedPeriod={selectedPeriod}
        estabelecimentos={estabelecimentos}
        userGrupos={userGrupos}
        selectedGrupoId={selectedGrupoId}
        currentUserId={userId}
      />
    </main>
  );
}
