use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace)]
pub struct VoterAccount {
    pub voter: Pubkey,
    pub poll_id: u64,
    pub has_voted: bool,
}

#[account]
#[derive(InitSpace)]
pub struct PollRegistry {
    pub count: u64,
}