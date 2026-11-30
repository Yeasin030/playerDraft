import { prisma, serialize } from './prisma';
import { AuthUser } from './auth';

export function calculateDynamicMaxBid(
  team: {
    id: number;
    total_budget: number;
    spent_budget: number;
    players?: { category_id: number }[];
  },
  category: { id: number; code: string; opening_bid: number },
  allCategories: { id: number; code: string; base_price: number; opening_bid: number }[]
) {
  const draftedCategoryIds = (team.players || []).map((p) => Number(p.category_id));
  const alreadyHasCategory = draftedCategoryIds.includes(category.id);
  const squadCount = draftedCategoryIds.length;

  const excludedCategoryIds = new Set([...draftedCategoryIds, category.id]);
  const unfilledOtherCategories = allCategories.filter((c) => !excludedCategoryIds.has(c.id));
  const requiredReserve = unfilledOtherCategories.reduce((sum, c) => sum + c.base_price, 0);

  const remainingBudget = Math.max(0, team.total_budget - team.spent_budget);
  const rawMaxBid = remainingBudget - requiredReserve;
  const maxBid = Math.max(0, rawMaxBid);

  let eligible = true;
  let reason: string | null = null;

  if (squadCount >= 9) {
    eligible = false;
    reason = 'Squad is full (9/9 players acquired)';
  } else if (alreadyHasCategory) {
    eligible = false;
    reason = `Already drafted a player in Category ${category.code}`;
  } else if (maxBid < category.opening_bid) {
    eligible = false;
    reason = `Budget limit (Max bid: ${maxBid} TK < Opening bid: ${category.opening_bid} TK)`;
  }

  return {
    team_id: team.id,
    remaining_budget: remainingBudget,
    required_reserve: requiredReserve,
    max_bid: maxBid,
    already_has_category: alreadyHasCategory,
    squad_count: squadCount,
    eligible,
    reason,
    unfilled_category_count: unfilledOtherCategories.length,
  };
}

export async function getTeamsSummary(currentCategory?: { id: number; code: string; opening_bid: number } | null) {
  const allCategoriesRaw = await prisma.categories.findMany({
    orderBy: { sort_order: 'asc' },
  });

  const allCategories = allCategoriesRaw.map((c) => ({
    id: Number(c.id),
    name: c.name,
    code: c.code,
    sort_order: c.sort_order,
    base_price: c.base_price,
    opening_bid: c.opening_bid,
    description: c.description,
  }));

  const teamsRaw = await prisma.teams.findMany({
    include: {
      users: true,
      players_players_sold_to_team_idToteams: {
        include: {
          categories: true,
        },
      },
    },
  });

  return teamsRaw.map((t) => {
    const draftedPlayers = (t.players_players_sold_to_team_idToteams || []).map((p: any) => ({
      id: Number(p.id),
      category_id: Number(p.category_id),
      name: p.name,
      role: p.role,
      image_url: p.image_url,
      category_code: p.categories?.code,
      sold_price: p.sold_price,
    }));

    const teamData = {
      id: Number(t.id),
      name: t.name,
      short_code: t.short_code,
      color: t.color,
      logo: t.logo,
      total_budget: t.total_budget,
      spent_budget: t.spent_budget,
      remaining_budget: Math.max(0, t.total_budget - t.spent_budget),
      squad_count: draftedPlayers.length,
      manager_name: t.users?.name || null,
      drafted_category_codes: draftedPlayers.map((p) => p.category_code).filter(Boolean),
      players: draftedPlayers,
    };

    const guard = currentCategory
      ? calculateDynamicMaxBid(
          {
            id: teamData.id,
            total_budget: teamData.total_budget,
            spent_budget: teamData.spent_budget,
            players: draftedPlayers,
          },
          currentCategory,
          allCategories
        )
      : null;

    return {
      ...teamData,
      guard,
    };
  });
}

export async function getAuctionPayload(user?: AuthUser | null) {
  let state = await prisma.auction_states.findFirst();

  if (!state) {
    const firstCat = await prisma.categories.findFirst({ orderBy: { sort_order: 'asc' } });
    state = await prisma.auction_states.create({
      data: {
        status: 'IDLE',
        timer_seconds: 20,
        is_timer_running: false,
        current_category_id: firstCat?.id,
      },
    });
  }

  let currentPlayer = null;
  if (state.current_player_id) {
    const p = await prisma.players.findUnique({
      where: { id: state.current_player_id },
      include: {
        categories: true,
        teams_players_current_highest_bidder_idToteams: true,
      },
    });
    if (p) {
      const cat = p.categories;
      const nextBidAmount = p.current_bid && p.current_bid > 0 ? p.current_bid + 50 : cat?.opening_bid || 550;
      const bidder = p.teams_players_current_highest_bidder_idToteams;

      currentPlayer = {
        id: Number(p.id),
        name: p.name,
        role: p.role,
        category_id: Number(p.category_id),
        category_code: cat?.code,
        category_name: cat?.name,
        base_price: cat?.base_price,
        opening_bid: cat?.opening_bid,
        current_bid: p.current_bid,
        next_bid_amount: nextBidAmount,
        current_highest_bidder: bidder
          ? {
              id: Number(bidder.id),
              name: bidder.name,
              short_code: bidder.short_code,
              color: bidder.color,
              logo: bidder.logo,
            }
          : null,
        batting_style: p.batting_style,
        bowling_style: p.bowling_style,
        nationality: p.nationality,
        jersey_number: p.jersey_number,
        image_url: p.image_url,
        matches_played: p.matches_played,
        runs: p.runs,
        batting_average: Number(p.batting_average),
        strike_rate: Number(p.strike_rate),
        wickets: p.wickets,
        economy_rate: Number(p.economy_rate),
        status: p.status,
      };
    }
  }

  const currentCategory = currentPlayer
    ? {
        id: currentPlayer.category_id,
        code: currentPlayer.category_code,
        name: currentPlayer.category_name,
        base_price: currentPlayer.base_price,
        opening_bid: currentPlayer.opening_bid,
      }
    : state.current_category_id
    ? await prisma.categories
        .findUnique({ where: { id: state.current_category_id } })
        .then((c) => (c ? { id: Number(c.id), code: c.code, name: c.name, base_price: c.base_price, opening_bid: c.opening_bid } : null))
    : null;

  const allCategoriesRaw = await prisma.categories.findMany({
    orderBy: { sort_order: 'asc' },
    include: {
      players: {
        select: { id: true, status: true },
      },
    },
  });

  const categories = allCategoriesRaw.map((c: any) => ({
    id: Number(c.id),
    name: c.name,
    code: c.code,
    sort_order: c.sort_order,
    base_price: c.base_price,
    opening_bid: c.opening_bid,
    description: c.description,
    total_count: (c.players || []).length,
    sold_count: (c.players || []).filter((p: any) => p.status === 'SOLD').length,
  }));

  const teamsSummary = await getTeamsSummary(currentCategory);

  let recentBids: any[] = [];
  if (state.current_player_id) {
    const bidsRaw = await prisma.bids.findMany({
      where: { player_id: state.current_player_id },
      orderBy: { id: 'desc' },
      take: 10,
      include: {
        teams: true,
      },
    });

    recentBids = bidsRaw.map((b: any) => ({
      id: Number(b.id),
      amount: b.amount,
      bid_count: b.bid_count,
      team_id: Number(b.team_id),
      team_name: b.teams?.name || 'Unknown Team',
      team_short_code: b.teams?.short_code || '',
      team_color: b.teams?.color || '#3b82f6',
      team_logo: b.teams?.logo || null,
      created_at: b.created_at ? (typeof b.created_at === 'string' ? b.created_at : b.created_at.toISOString()) : new Date().toISOString(),
    }));
  }

  const upcomingPlayersRaw = await prisma.players.findMany({
    where: { status: { in: ['UPCOMING', 'UNSOLD'] } },
    orderBy: [{ category_id: 'asc' }, { stage_order: 'asc' }],
    include: {
      categories: true,
    },
  });

  const upcomingPlayers = upcomingPlayersRaw.map((p) => ({
    id: Number(p.id),
    name: p.name,
    role: p.role,
    status: p.status,
    category_id: Number(p.category_id),
    category_code: p.categories?.code,
    image_url: p.image_url,
    base_price: p.categories?.base_price,
    opening_bid: p.categories?.opening_bid,
    stage_order: p.stage_order,
  }));

  const allPlayersCount = await prisma.players.count();
  const soldPlayersCount = await prisma.players.count({ where: { status: 'SOLD' } });
  const unsoldPlayersCount = await prisma.players.count({ where: { status: 'UNSOLD' } });

  let myTeam = null;
  if (user?.is_manager && user.team_id) {
    myTeam = teamsSummary.find((t) => t.id === user.team_id) || null;
  }

  const lastSoldPlayerModel = await prisma.players.findFirst({
    where: { status: 'SOLD' },
    orderBy: { updated_at: 'desc' },
    include: {
      categories: true,
      teams_players_sold_to_team_idToteams: true,
    },
  });

  const lastSoldPlayer = lastSoldPlayerModel
    ? {
        id: Number(lastSoldPlayerModel.id),
        name: lastSoldPlayerModel.name,
        sold_price: lastSoldPlayerModel.sold_price,
        category_code: lastSoldPlayerModel.categories?.code,
        team_name: lastSoldPlayerModel.teams_players_sold_to_team_idToteams?.name,
        team_short_code: lastSoldPlayerModel.teams_players_sold_to_team_idToteams?.short_code,
        team_color: lastSoldPlayerModel.teams_players_sold_to_team_idToteams?.color,
        team_logo: lastSoldPlayerModel.teams_players_sold_to_team_idToteams?.logo,
      }
    : null;

  const lastUnsoldPlayerModel = await prisma.players.findFirst({
    where: { status: 'UNSOLD' },
    orderBy: { updated_at: 'desc' },
    include: { categories: true },
  });

  const lastUnsoldPlayer = lastUnsoldPlayerModel
    ? {
        id: Number(lastUnsoldPlayerModel.id),
        name: lastUnsoldPlayerModel.name,
        category_code: lastUnsoldPlayerModel.categories?.code,
      }
    : null;

  let timerRemaining = state.timer_seconds;
  if (state.is_timer_running && state.timer_ends_at) {
    const diff = Math.floor((new Date(state.timer_ends_at).getTime() - Date.now()) / 1000);
    timerRemaining = Math.max(0, diff);
  }

  return {
    state: {
      status: state.status,
      timer_seconds: timerRemaining,
      is_timer_running: state.is_timer_running,
      current_player_id: state.current_player_id ? Number(state.current_player_id) : null,
      current_category_id: currentCategory?.id || null,
    },
    current_player: currentPlayer,
    current_category: currentCategory,
    categories,
    teams: teamsSummary,
    recent_bids: recentBids,
    upcoming_players: upcomingPlayers,
    my_team: myTeam,
    last_sold_player: lastSoldPlayer,
    last_unsold_player: lastUnsoldPlayer,
    server_time: Math.floor(Date.now() / 1000),
    stats: {
      total_players: allPlayersCount,
      sold_players: soldPlayersCount,
      unsold_players: unsoldPlayersCount,
      remaining_players: allPlayersCount - soldPlayersCount,
    },
    auth_user: user || null,
  };
}

export async function placeBid(user: AuthUser, playerId: number, teamId?: number | null) {
  let targetTeamId: number;
  if (user.is_manager) {
    if (!user.team_id) throw new Error('No team is linked to your manager account.');
    targetTeamId = user.team_id;
  } else if (user.is_admin) {
    if (!teamId) throw new Error('Admin must select a team to place a bid on their behalf.');
    targetTeamId = teamId;
  } else {
    throw new Error('Unauthorized role for bidding.');
  }

  return await prisma.$transaction(async (tx) => {
    const player = await tx.players.findUnique({
      where: { id: BigInt(playerId) },
      include: { categories: true },
    });

    if (!player || player.status !== 'ON_STAGE') {
      throw new Error(`Player is not currently on the auction block.`);
    }

    const team = await tx.teams.findUnique({
      where: { id: BigInt(targetTeamId) },
      include: { players_players_sold_to_team_idToteams: true },
    });

    if (!team) throw new Error('Team not found.');

    if (player.current_highest_bidder_id && Number(player.current_highest_bidder_id) === targetTeamId) {
      throw new Error(`Team '${team.name}' is already the highest bidder. Self-bidding is not allowed.`);
    }

    const draftedCategoryIds = team.players_players_sold_to_team_idToteams.map((p) => Number(p.category_id));
    if (draftedCategoryIds.length >= 9) {
      throw new Error(`Team '${team.name}' already drafted maximum 9 players.`);
    }

    if (draftedCategoryIds.includes(Number(player.category_id))) {
      throw new Error(`Team '${team.name}' already won a player in Category ${player.categories.code}.`);
    }

    const allCategoriesRaw = await tx.categories.findMany({ orderBy: { sort_order: 'asc' } });
    const allCategories = allCategoriesRaw.map((c) => ({
      id: Number(c.id),
      code: c.code,
      base_price: c.base_price,
      opening_bid: c.opening_bid,
    }));

    const guard = calculateDynamicMaxBid(
      {
        id: Number(team.id),
        total_budget: team.total_budget,
        spent_budget: team.spent_budget,
        players: team.players_players_sold_to_team_idToteams.map((p) => ({ category_id: Number(p.category_id) })),
      },
      { id: Number(player.categories.id), code: player.categories.code, opening_bid: player.categories.opening_bid },
      allCategories
    );

    const nextBid = player.current_bid && player.current_bid > 0 ? player.current_bid + 50 : player.categories.opening_bid;

    if (nextBid > guard.max_bid) {
      throw new Error(
        `Bid of ${nextBid} TK exceeds dynamic max bid limit (${guard.max_bid} TK). Reserve of ${guard.required_reserve} TK must be retained.`
      );
    }

    const bidCount = (await tx.bids.count({ where: { player_id: player.id } })) + 1;

    const bid = await tx.bids.create({
      data: {
        player_id: player.id,
        team_id: team.id,
        amount: nextBid,
        bid_count: bidCount,
      },
    });

    const updatedPlayer = await tx.players.update({
      where: { id: player.id },
      data: {
        current_bid: nextBid,
        current_highest_bidder_id: team.id,
      },
      include: {
        categories: true,
        teams_players_current_highest_bidder_idToteams: true,
      },
    });

    const endsAt = new Date(Date.now() + 20 * 1000);
    const state = await tx.auction_states.findFirst();
    if (state) {
      await tx.auction_states.update({
        where: { id: state.id },
        data: {
          timer_seconds: 20,
          timer_ends_at: endsAt,
          is_timer_running: true,
        },
      });
    }

    return {
      success: true,
      bid: serialize(bid),
      player: serialize(updatedPlayer),
    };
  });
}

export async function shuffleUpcomingPlayers(categoryId?: number) {
  const whereClause: any = { status: { in: ['UPCOMING', 'UNSOLD'] } };
  if (categoryId) {
    whereClause.category_id = BigInt(categoryId);
  }

  const players = await prisma.players.findMany({
    where: whereClause,
    orderBy: { stage_order: 'asc' },
  });

  if (players.length <= 1) return { shuffled: players.length };

  const orders = players.map((p: any, idx: number) => p.stage_order ?? idx + 1).sort((a: number, b: number) => a - b);
  // Fisher-Yates shuffle of order slots
  for (let i = orders.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [orders[i], orders[j]] = [orders[j], orders[i]];
  }

  await prisma.$transaction(async (tx) => {
    for (let i = 0; i < players.length; i++) {
      await tx.players.update({
        where: { id: BigInt(players[i].id) },
        data: { stage_order: orders[i] },
      });
    }
  });

  return { shuffled: players.length };
}

export async function setActiveCategory(categoryId: number) {
  const category = await prisma.categories.findUnique({
    where: { id: BigInt(categoryId) },
  });
  if (!category) throw new Error('Category not found.');

  const state = await prisma.auction_states.findFirst();
  if (state) {
    await prisma.auction_states.update({
      where: { id: state.id },
      data: {
        status: 'IN_PROGRESS',
        current_category_id: BigInt(categoryId),
      },
    });
  }

  return serialize(category);
}

export async function bringPlayerToStage(playerId: number) {
  return await prisma.$transaction(async (tx) => {
    const player = await tx.players.findUnique({
      where: { id: BigInt(playerId) },
      include: { categories: true },
    });

    if (!player) throw new Error('Player not found.');
    if (player.status === 'SOLD') throw new Error(`Player ${player.name} has already been sold.`);

    await tx.players.updateMany({
      where: {
        status: 'ON_STAGE',
        id: { not: BigInt(playerId) },
      },
      data: {
        status: 'UNSOLD',
        current_bid: null,
        current_highest_bidder_id: null,
      },
    });

    const updated = await tx.players.update({
      where: { id: BigInt(playerId) },
      data: {
        status: 'ON_STAGE',
        current_bid: null,
        current_highest_bidder_id: null,
      },
      include: { categories: true },
    });

    const state = await tx.auction_states.findFirst();
    const endsAt = new Date(Date.now() + 20 * 1000);
    if (state) {
      await tx.auction_states.update({
        where: { id: state.id },
        data: {
          status: 'IN_PROGRESS',
          current_player_id: BigInt(playerId),
          current_category_id: updated.category_id,
          timer_seconds: 20,
          timer_ends_at: endsAt,
          is_timer_running: true,
        },
      });
    }

    return serialize(updated);
  });
}

export async function sellPlayer(playerId: number) {
  return await prisma.$transaction(async (tx) => {
    const player = await tx.players.findUnique({
      where: { id: BigInt(playerId) },
      include: { categories: true, teams_players_current_highest_bidder_idToteams: true },
    });

    if (!player || player.status !== 'ON_STAGE') {
      throw new Error(`Player is not on stage.`);
    }

    if (!player.current_highest_bidder_id || !player.current_bid) {
      throw new Error(`Cannot sell player without any active bids. Use 'Mark Unsold' instead.`);
    }

    const team = await tx.teams.findUnique({
      where: { id: player.current_highest_bidder_id },
    });
    if (!team) throw new Error('Winning team not found.');

    await tx.teams.update({
      where: { id: team.id },
      data: {
        spent_budget: team.spent_budget + player.current_bid,
      },
    });

    const sold = await tx.players.update({
      where: { id: player.id },
      data: {
        status: 'SOLD',
        sold_to_team_id: team.id,
        sold_price: player.current_bid,
      },
      include: { categories: true, teams_players_sold_to_team_idToteams: true },
    });

    const state = await tx.auction_states.findFirst();
    if (state) {
      await tx.auction_states.update({
        where: { id: state.id },
        data: {
          current_player_id: null,
          is_timer_running: false,
        },
      });
    }

    return {
      success: true,
      player: serialize(sold),
      message: `SOLD! ${player.name} sold to ${team.name} for ${player.current_bid} TK!`,
    };
  });
}

export async function markUnsold(playerId: number) {
  return await prisma.$transaction(async (tx) => {
    const player = await tx.players.findUnique({
      where: { id: BigInt(playerId) },
    });
    if (!player) throw new Error('Player not found.');

    const updated = await tx.players.update({
      where: { id: BigInt(playerId) },
      data: {
        status: 'UNSOLD',
        current_bid: null,
        current_highest_bidder_id: null,
      },
      include: { categories: true },
    });

    const state = await tx.auction_states.findFirst();
    if (state) {
      await tx.auction_states.update({
        where: { id: state.id },
        data: {
          current_player_id: null,
          is_timer_running: false,
        },
      });
    }

    return serialize(updated);
  });
}

export async function syncTimer(seconds: number, isRunning: boolean) {
  const state = await prisma.auction_states.findFirst();
  if (state) {
    const endsAt = isRunning ? new Date(Date.now() + seconds * 1000) : null;
    await prisma.auction_states.update({
      where: { id: state.id },
      data: {
        timer_seconds: seconds,
        is_timer_running: isRunning,
        timer_ends_at: endsAt,
      },
    });
  }
  return { success: true };
}

export async function resetAuction() {
  await prisma.$transaction(async (tx) => {
    await tx.bids.deleteMany();
    await tx.players.updateMany({
      data: {
        status: 'UPCOMING',
        current_bid: null,
        current_highest_bidder_id: null,
        sold_to_team_id: null,
        sold_price: null,
      },
    });
    await tx.teams.updateMany({
      data: {
        spent_budget: 0,
      },
    });

    const firstCat = await tx.categories.findFirst({ orderBy: { sort_order: 'asc' } });
    const state = await tx.auction_states.findFirst();
    if (state) {
      await tx.auction_states.update({
        where: { id: state.id },
        data: {
          status: 'IDLE',
          current_player_id: null,
          current_category_id: firstCat?.id,
          timer_seconds: 20,
          timer_ends_at: null,
          is_timer_running: false,
        },
      });
    }
  });

  return { success: true };
}
