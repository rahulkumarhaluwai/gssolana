use anchor_lang::prelude::*;

#[error_code]
pub enum ErrorCode {
    #[msg("Unauthorized")]
    Unauthorized,

    #[msg("Voting has not started yet")]
    VotingNotStarted,

    #[msg("Voting has ended")]
    VotingEnded,

    #[msg("Poll end time must be after start time")]
    InvalidTimeRange,

    #[msg("Poll has been closed")]
    PollClosed,

    #[msg("Poll id does not match the current registry count")]
    PollIdMismatch,

    #[msg("This poll already has the maximum number of candidates")]
    MaxCandidatesReached,
}