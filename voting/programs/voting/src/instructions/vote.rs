use anchor_lang::prelude::*;

use crate::{
    state::{CandidateAccount, PollAccount, VoterAccount},
    ErrorCode,
};

#[derive(Accounts)]
#[instruction(poll_id: u64, candidate: String)]
pub struct Vote<'info> {
    #[account(mut)]
    pub signer: Signer<'info>,

    #[account(
        mut,
        seeds = [b"poll", poll_id.to_le_bytes().as_ref()],
        bump
    )]
    pub poll_account: Account<'info, PollAccount>,

    #[account(
        mut,
        seeds = [poll_id.to_le_bytes().as_ref(), candidate.as_ref()],
        bump
    )]
    pub candidate_account: Account<'info, CandidateAccount>,

    #[account(
    init,
    payer = signer,
    space = 8 + VoterAccount::INIT_SPACE,
    seeds = [
        b"voter",
        poll_id.to_le_bytes().as_ref(),
        signer.key().as_ref()
    ],
    bump
)]
pub voter_account: Account<'info, VoterAccount>,

pub system_program: Program<'info, System>,
}

pub fn vote(
    ctx: Context<Vote>,
    poll_id: u64,
    _candidate: String,
) -> Result<()> {
    let current_time = Clock::get()?.unix_timestamp;

    let poll = &ctx.accounts.poll_account;

    if current_time <= poll.poll_voting_start as i64 {
        return err!(ErrorCode::VotingNotStarted);
    }

    if current_time > poll.poll_voting_end as i64 {
        return err!(ErrorCode::VotingEnded);
    }

    let voter = &mut ctx.accounts.voter_account;

voter.voter = ctx.accounts.signer.key();
voter.poll_id = poll_id;
voter.has_voted = true;

ctx.accounts.candidate_account.candidate_votes += 1;

    Ok(())
}