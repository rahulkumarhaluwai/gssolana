pub mod constants;
pub mod error;
pub mod state;

use anchor_lang::prelude::*;

pub use constants::*;
use crate::error::ErrorCode;
pub use state::*;

declare_id!("AgHY6vfPzSzeEtCj7zyoDurpqiTkuHd3rd23dX6aVEaw");

#[program]
pub mod voting {
    use super::*;

    pub fn initialize_registry(_ctx: Context<InitializeRegistry>) -> Result<()> {
        // poll_registry.count starts at 0 automatically (zero-initialized on creation).
        Ok(())
    }

    pub fn init_poll(
        ctx: Context<InitPoll>,
        poll_id: u64,
        start: u64,
        end: u64,
        name: String,
        description: String,
    ) -> Result<()> {
        require!(end > start, ErrorCode::InvalidTimeRange);

        require_eq!(
            poll_id,
            ctx.accounts.poll_registry.count,
            ErrorCode::PollIdMismatch
        );

        let poll = &mut ctx.accounts.poll_account;

poll.authority = ctx.accounts.signer.key();
poll.poll_name = name;
poll.poll_description = description;
poll.poll_voting_start = start;
poll.poll_voting_end = end;
poll.poll_option_index = 0;
poll.poll_closed = false;

        ctx.accounts.poll_registry.count += 1;

        Ok(())
    }

    pub fn initialize_candidate(
    ctx: Context<InitializeCandidate>,
    _poll_id: u64,
    candidate: String,
) -> Result<()> {

    require_keys_eq!(
        ctx.accounts.poll_account.authority,
        ctx.accounts.signer.key(),
        ErrorCode::Unauthorized
    );

    require!(
        ctx.accounts.poll_account.candidate_names.len() < MAX_CANDIDATES as usize,
        ErrorCode::MaxCandidatesReached
    );

    ctx.accounts.candidate_account.candidate_name = candidate.clone();
    ctx.accounts.poll_account.poll_option_index += 1;
    ctx.accounts.poll_account.candidate_names.push(candidate);

    Ok(())
}

    pub fn vote(
    ctx: Context<Vote>,
    poll_id: u64,
    _candidate: String,
) -> Result<()> {
        if ctx.accounts.poll_account.poll_closed {
            return Err(ErrorCode::PollClosed.into());
        }

        let current_time = Clock:: get()?.unix_timestamp;
        if current_time > (ctx.accounts.poll_account.poll_voting_end as i64){
            return Err(ErrorCode:: VotingEnded.into());
        }
        if current_time <= (ctx.accounts.poll_account.poll_voting_start as i64){
            return Err(ErrorCode:: VotingNotStarted.into());
        }

        let candidate = &mut ctx.accounts.candidate_account;
        candidate.candidate_votes += 1;

        let voter = &mut ctx.accounts.voter_account;
        voter.voter = ctx.accounts.signer.key();
        voter.poll_id = poll_id;
        voter.has_voted = true;

        Ok(())
    }

    pub fn close_poll(ctx: Context<ClosePoll>, _poll_id: u64) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.poll_account.authority,
            ctx.accounts.signer.key(),
            ErrorCode::Unauthorized
        );

        ctx.accounts.poll_account.poll_closed = true;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitializeRegistry<'info> {
    #[account(mut)]
    pub signer: Signer<'info>,
    #[account(
        init,
        payer = signer,
        space = 8 + PollRegistry::INIT_SPACE,
        seeds = [b"poll_registry".as_ref()],
        bump
    )]
    pub poll_registry: Account<'info, PollRegistry>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(poll_id: u64)]
pub struct InitPoll<'info> {
    #[account(mut)]
    pub signer: Signer<'info>,
    #[account(
        mut,
        seeds = [b"poll_registry".as_ref()],
        bump
    )]
    pub poll_registry: Account<'info, PollRegistry>,
    #[account(
        init,
        payer = signer,
        space = 8 + PollAccount::INIT_SPACE,
        seeds = [b"poll".as_ref(), poll_id.to_le_bytes().as_ref()],
        bump
    )]
    pub poll_account: Account<'info, PollAccount>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(poll_id: u64, candidate: String)]
pub struct InitializeCandidate<'info> {
    #[account(mut)]
    pub signer: Signer<'info>,
    #[account(
        mut,
        seeds = [b"poll".as_ref(), poll_id.to_le_bytes().as_ref()],
        bump
    )]
    pub poll_account: Account<'info, PollAccount>,
    #[account(
        init,
        payer = signer,
        space = 8 + CandidateAccount::INIT_SPACE,
        seeds = [poll_id.to_le_bytes().as_ref(), candidate.as_ref()],
        bump
    )]
    pub candidate_account: Account<'info, CandidateAccount>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(poll_id: u64, candidate: String)]
pub struct Vote<'info> {
    #[account(mut)]
    pub signer: Signer<'info>,
    #[account(
        mut,
        seeds = [b"poll".as_ref(), poll_id.to_le_bytes().as_ref()],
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

#[derive(Accounts)]
#[instruction(poll_id: u64)]
pub struct ClosePoll<'info> {
    pub signer: Signer<'info>,

    #[account(
        mut,
        seeds = [b"poll".as_ref(), poll_id.to_le_bytes().as_ref()],
        bump
    )]
    pub poll_account: Account<'info, PollAccount>,
}

#[account]
#[derive(InitSpace)]
pub struct PollAccount {
    pub authority: Pubkey,

    #[max_len(32)]
    pub poll_name: String,

    #[max_len(280)]
    pub poll_description: String,

    pub poll_voting_start: u64,
    pub poll_voting_end: u64,
    pub poll_option_index: u64,
    pub poll_closed: bool,

    #[max_len(10, 32)]
    pub candidate_names: Vec<String>,
}

#[account]
#[derive(InitSpace)]
pub struct CandidateAccount {
    #[max_len(32)]
    pub candidate_name: String,
    pub candidate_votes: u64,
}