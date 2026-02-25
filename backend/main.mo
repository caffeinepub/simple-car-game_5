actor {
  var highScore = 0;

  public shared ({ caller }) func submit(newHighScore : Nat) : async () {
    highScore := Nat.max(highScore, newHighScore);
  };

  public query ({ caller }) func getHighScore() : async Nat {
    highScore;
  };
};
