use anchor_lang::prelude::*;

#[error_code]
pub enum ErrorCode {
    #[msg("Unauthorized")]
    Unauthorized,

    #[msg("Voting has not started yet")]
    VotingNotStarted,

    #[msg("Voting has ended")]
    VotingEnded,
}