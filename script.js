// Unicode das peças (brancas maiúsculas, pretas minúsculas)
const PIECES_UNICODE = {
  'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚', 'p': '♟',
  'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔', 'P': '♙'
};

// Estado inicial do tabuleiro
let boardState = [
  ['r','n','b','q','k','b','n','r'],
  ['p','p','p','p','p','p','p','p'],
  ['','','','','','','',''],
  ['','','','','','','',''],
  ['','','','','','','',''],
  ['','','','','','','',''],
  ['P','P','P','P','P','P','P','P'],
  ['R','N','B','Q','K','B','N','R']
];

let selectedSquare = null; // [row, col]
let possibleMoves = [];    // array de movimentos possíveis [[r,c],...]
let currentPlayer = 'white'; // 'white' ou 'black'

const boardElement = document.getElementById('board');
const currentPlayerElement = document.getElementById('currentPlayer');
const whiteClockElement = document.getElementById('whiteClock');
const blackClockElement = document.getElementById('blackClock');
const whiteCapturedElement = document.getElementById('whiteCaptured');
const blackCapturedElement = document.getElementById('blackCaptured');
const resetBtn = document.getElementById('resetBtn');

let whiteTime = 5 * 60;
let blackTime = 5 * 60;
let timerInterval = null;

// Peças capturadas
let whiteCaptured = [];
let blackCaptured = [];

// --- Funções de formatação ---

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
}

// Atualiza os relógios
function updateClocks() {
  whiteClockElement.textContent = `Brancas: ${formatTime(whiteTime)}`;
  blackClockElement.textContent = `Pretas: ${formatTime(blackTime)}`;
}

// Atualiza área de peças capturadas
function updateCaptured() {
  whiteCapturedElement.textContent = 'Capturadas: ' + whiteCaptured.map(p => PIECES_UNICODE[p]).join(' ');
  blackCapturedElement.textContent = 'Capturadas: ' + blackCaptured.map(p => PIECES_UNICODE[p]).join(' ');
}

// --- Timer ---

function startTimer() {
  if (timerInterval) clearInterval(timerInterval);

  timerInterval = setInterval(() => {
    if (currentPlayer === 'white') {
      whiteTime--;
      if (whiteTime <= 0) {
        alert('Tempo das Brancas acabou! Pretas vencem!');
        resetGame();
      }
    } else {
      blackTime--;
      if (blackTime <= 0) {
        alert('Tempo das Pretas acabou! Brancas vencem!');
        resetGame();
      }
    }
    updateClocks();
  }, 1000);
}

// --- Cria o tabuleiro visualmente ---

function createBoard() {
  boardElement.innerHTML = '';
  for(let row=0; row<8; row++) {
    for(let col=0; col<8; col++) {
      const square = document.createElement('div');
      square.classList.add('square');
      square.classList.add( (row + col) % 2 === 0 ? 'light' : 'dark' );
      square.dataset.row = row;
      square.dataset.col = col;

      const piece = boardState[row][col];
      if(piece) {
        square.textContent = PIECES_UNICODE[piece];
        square.style.color = (piece === piece.toUpperCase()) ? 'black' : 'white';
      }

      // Marcar selecionada
      if(selectedSquare && selectedSquare[0] === row && selectedSquare[1] === col) {
        square.classList.add('selected');
      }

      // Marcar possíveis movimentos
      if(possibleMoves.some(move => move[0] === row && move[1] === col)) {
        square.classList.add('possible-move');
      }

      square.addEventListener('click', onSquareClick);
      boardElement.appendChild(square);
    }
  }
}

// --- Verifica se a peça é do jogador atual ---
function isPlayersPiece(piece) {
  if (!piece) return false;
  if (currentPlayer === 'white') return piece === piece.toUpperCase();
  else return piece === piece.toLowerCase();
}

// --- Muda jogador ---
function togglePlayer() {
  currentPlayer = currentPlayer === 'white' ? 'black' : 'white';
  currentPlayerElement.textContent = currentPlayer === 'white' ? 'Brancas' : 'Pretas';
}

// --- Movimento básico das peças ---

function isValidMove(fromRow, fromCol, toRow, toCol, checkKingSafety = true) {
  const piece = boardState[fromRow][fromCol];
  if(!piece) return false;

  if(fromRow === toRow && fromCol === toCol) return false;

  const target = boardState[toRow][toCol];

  // Não pode capturar peça própria
  if(target && isPlayersPiece(target)) return false;

  const pieceLower = piece.toLowerCase();
  const dir = (piece === piece.toUpperCase()) ? -1 : 1; // peões brancos sobem (-1), pretos descem (+1)

  const rowDiff = toRow - fromRow;
  const colDiff = toCol - fromCol;

  // Função para checar caminho livre (exceto cavalo)
  function isPathClear() {
    const rowStep = Math.sign(toRow - fromRow);
    const colStep = Math.sign(toCol - fromCol);

    let r = fromRow + rowStep;
    let c = fromCol + colStep;

    while(r !== toRow || c !== toCol) {
      if(boardState[r][c] !== '') return false;
      r += rowStep;
      c += colStep;
    }
    return true;
  }

  switch(pieceLower) {
    case 'p': // Peão
      // Movimento normal 1 casa à frente
      if(colDiff === 0 && rowDiff === dir && !target) return true;

      // Movimento inicial 2 casas
      if(colDiff === 0 && rowDiff === 2 * dir && !target &&
         ((fromRow === 6 && piece === 'P') || (fromRow === 1 && piece === 'p')) &&
         boardState[fromRow + dir][fromCol] === '') return true;

      // Captura diagonal
      if(Math.abs(colDiff) === 1 && rowDiff === dir && target && !isPlayersPiece(target)) return true;

      return false;

    case 'r': // Torre
      if(rowDiff !== 0 && colDiff !== 0) return false;
      if(!isPathClear()) return false;
      return true;

    case 'n': // Cavalo
      if(!((Math.abs(rowDiff) === 2 && Math.abs(colDiff) === 1) ||
           (Math.abs(rowDiff) === 1 && Math.abs(colDiff) === 2))) return false;
      return true;

    case 'b': // Bispo
      if(Math.abs(rowDiff) !== Math.abs(colDiff)) return false;
      if(!isPathClear()) return false;
      return true;

    case 'q': // Rainha
      if(rowDiff === 0 || colDiff === 0 || Math.abs(rowDiff) === Math.abs(colDiff)) {
        if(!isPathClear()) return false;
        return true;
      }
      return false;

    case 'k': // Rei
      if(Math.abs(rowDiff) <= 1 && Math.abs(colDiff) <= 1) return true;
      // TODO: roque pode ser implementado depois
      return false;

    default:
      return false;
  }
}

// --- Verifica se o rei do jogador está em xeque ---
function isInCheck(player, board = boardState) {
  const king = player === 'white' ? 'K' : 'k';

  // Encontra posição do rei
  let kingPos = null;
  for(let r=0; r<8; r++) {
    for(let c=0; c<8; c++) {
      if(board[r][c] === king) {
        kingPos = [r, c];
        break;
      }
    }
    if(kingPos) break;
  }

  if(!kingPos) return true; // rei capturado (teoricamente)

  // Verifica se alguma peça adversária pode capturar o rei
  for(let r=0; r<8; r++) {
    for(let c=0; c<8; c++) {
      const piece = board[r][c];
      if(piece && ((player === 'white' && piece === piece.toLowerCase()) || (player === 'black' && piece === piece.toUpperCase()))) {
        if(isValidMove(r, c, kingPos[0], kingPos[1], false)) {
          return true;
        }
      }
    }
  }
  return false;
}

// --- Gera todos movimentos possíveis para uma peça (sem considerar xeque) ---
function generateMovesForPiece(row, col) {
  let moves = [];
  for(let r=0; r<8; r++) {
    for(let c=0; c<8; c++) {
      if(isValidMove(row, col, r, c)) {
        moves.push([r, c]);
      }
    }
  }
  return moves;
}

// --- Gera movimentos válidos para a peça, filtrando movimentos que deixariam rei em xeque ---
function generateValidMoves(row, col) {
  const piece = boardState[row][col];
  if(!piece) return [];

  const player = (piece === piece.toUpperCase()) ? 'white' : 'black';
  let moves = generateMovesForPiece(row, col);

  // Filtra os movimentos que não deixam o rei em xeque
  let validMoves = moves.filter(move => {
    const [toRow, toCol] = move;

    // Clona o tabuleiro temporariamente
    const tempBoard = boardState.map(row => row.slice());

    // Move temporariamente a peça
    tempBoard[toRow][toCol] = tempBoard[row][col];
    tempBoard[row][col] = '';

    // Verifica se fica em xeque
    return !isInCheck(player, tempBoard);
  });

  return validMoves;
}

// --- Lida com clique na casa ---
function onSquareClick(e) {
  const row = parseInt(e.currentTarget.dataset.row);
  const col = parseInt(e.currentTarget.dataset.col);
  const clickedPiece = boardState[row][col];

  // Se não tem peça selecionada e clicou numa peça do jogador atual
  if(!selectedSquare) {
    if(clickedPiece && isPlayersPiece(clickedPiece)) {
      selectedSquare = [row, col];
      possibleMoves = generateValidMoves(row, col);
      createBoard();
    }
    return;
  }

  // Se clicou na mesma casa selecionada, desmarcar
  if(selectedSquare[0] === row && selectedSquare[1] === col) {
    selectedSquare = null;
    possibleMoves = [];
    createBoard();
    return;
  }

  // Se a casa clicada é um movimento válido
  if(possibleMoves.some(move => move[0] === row && move[1] === col)) {
    movePiece(selectedSquare[0], selectedSquare[1], row, col);
    selectedSquare = null;
    possibleMoves = [];

    // Após mover, verifica xeque e xeque-mate
    const opponent = currentPlayer === 'white' ? 'black' : 'white';
    if(isInCheck(opponent)) {
      if(isCheckMate(opponent)) {
        alert(`Xeque-mate! ${currentPlayer === 'white' ? 'Brancas' : 'Pretas'} vencem!`);
        resetGame();
        return;
      } else {
        alert('Xeque!');
      }
    }

    togglePlayer();
    updateClocks();
    createBoard();
  } else {
    // Movimento inválido, desmarcar
    selectedSquare = null;
    possibleMoves = [];
    createBoard();
  }
}

// --- Move a peça e trata peças capturadas ---
function movePiece(fromRow, fromCol, toRow, toCol) {
  const movingPiece = boardState[fromRow][fromCol];
  const capturedPiece = boardState[toRow][toCol];

  // Se capturou, guarda a peça capturada no array certo
  if(capturedPiece) {
    if(capturedPiece === capturedPiece.toUpperCase()) {
      whiteCaptured.push(capturedPiece);
    } else {
      blackCaptured.push(capturedPiece);
    }
    updateCaptured();
  }

  // Atualiza o tabuleiro
  boardState[toRow][toCol] = movingPiece;
  boardState[fromRow][fromCol] = '';
}

// --- Verifica se jogador está em xeque-mate ---
function isCheckMate(player) {
  // Se não está em xeque, não é mate
  if(!isInCheck(player)) return false;

  // Verifica se o jogador tem algum movimento válido
  for(let r=0; r<8; r++) {
    for(let c=0; c<8; c++) {
      const piece = boardState[r][c];
      if(piece && ((player === 'white' && piece === piece.toUpperCase()) || (player === 'black' && piece === piece.toLowerCase()))) {
        const moves = generateValidMoves(r, c);
        if(moves.length > 0) return false; // ainda pode mover alguma peça
      }
    }
  }

  // Nenhum movimento possível, é xeque-mate
  return true;
}

// --- Reseta o jogo para estado inicial ---
function resetGame() {
  boardState = [
    ['r','n','b','q','k','b','n','r'],
    ['p','p','p','p','p','p','p','p'],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['P','P','P','P','P','P','P','P'],
    ['R','N','B','Q','K','B','N','R']
  ];
  selectedSquare = null;
  possibleMoves = [];
  currentPlayer = 'white';
  whiteCaptured = [];
  blackCaptured = [];
  whiteTime = 5 * 60;
  blackTime = 5 * 60;

  currentPlayerElement.textContent = 'Brancas';
  updateCaptured();
  updateClocks();
  createBoard();
  startTimer();
}

// --- Inicialização ---
currentPlayerElement.textContent = 'Brancas';
updateCaptured();
updateClocks();
createBoard();
startTimer();

resetBtn.addEventListener('click', resetGame);
