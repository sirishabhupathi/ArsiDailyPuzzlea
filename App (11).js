import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, SafeAreaView,
  Platform, StatusBar, Animated, Modal, Switch, ScrollView,
  useWindowDimensions, Vibration, Image,
  Share, BackHandler,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import WORD_LIST from './words';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { useFonts } from 'expo-font';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';


const STORAGE_KEY = '@arsi_daily_puzzles_v2';
const WORDS = new Set(WORD_LIST.split(' '));
const LIGHT_BLUE = '#A9D6F5';
const BRAND = {
  blue: '#4894FA',
  bluePale: '#E6F1FD',
  red: '#FF4759',
  greySoft: '#EEF1F4',
  greyBorder: '#CBD2D9',
};
const CONFETTI_COLORS = [BRAND.blue, BRAND.blue, BRAND.red, '#FFCA3A', '#A8CBFC', '#FFFFFF'];
const LEAP_GREEN_CELLS = new Set([0, 1, 4, 5, 10, 11, 14, 15]);
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const EST_EPOCH_DAY_NUM = Math.floor(Date.UTC(2026, 11, 23) / 86400000); // Dec 23, 2026 EST

const PUZZLE_BANK = [
  { classic: { min: 6, path: ['BRICK', 'TRICK', 'TRACK', 'TRACE', 'TRADE', 'GRADE', 'GLADE'], start: 'BRICK', end: 'GLADE', hints: ['Magic prank', 'Path for runners', 'Follow an outline', 'Swap goods', 'School mark', 'Open space in a forest'] }, leap: { min: 3, path: ['BLACK', 'BRICK', 'TRICE', 'TWINE'], start: 'BLACK', end: 'TWINE', hints: ['Building block', 'In a ___ (very quickly)', 'Strong string'] } },
  { classic: { min: 6, path: ['BLACK', 'CLACK', 'CLICK', 'CHICK', 'THICK', 'THINK', 'THING'], start: 'BLACK', end: 'THING', hints: ['Sharp knocking sound', 'Mouse button sound', 'Baby hen', 'Not thin', 'Use your brain', 'An object'] }, leap: { min: 3, path: ['SHORE', 'SHARK', 'SPANK', 'BLANK'], start: 'SHORE', end: 'BLANK', hints: ['Ocean hunter', 'Swat on the bottom', 'Empty space'] } },
  { classic: { min: 6, path: ['SPORT', 'SPORE', 'SHORE', 'SHARE', 'SHALE', 'WHALE', 'WHILE'], start: 'SPORT', end: 'WHILE', hints: ['Seed of a fungus', 'Edge of the sea', 'Split with others', 'Layered rock', 'Largest sea animal', 'During the time that'] }, leap: { min: 3, path: ['BREAD', 'TREND', 'TRUNK', 'CHUNK'], start: 'BREAD', end: 'CHUNK', hints: ['What is in fashion', "Elephant's nose", 'Thick piece'] } },
  { classic: { min: 5, path: ['CLOCK', 'CLICK', 'SLICK', 'SLICE', 'SPICE', 'SPINE', 'SHINE'], start: 'CLOCK', end: 'SHINE', hints: ['Mouse button sound', 'Smooth and glossy', 'Piece of pie', 'Cinnamon, for one', 'Backbone', 'Give off light'] }, leap: { min: 3, path: ['STONE', 'SHORE', 'CHORD', 'CHARM'], start: 'STONE', end: 'CHARM', hints: ['Edge of the sea', 'Notes played together', 'Lucky trinket'] } },
  { classic: { min: 5, path: ['BRAVE', 'BRACE', 'TRACE', 'TRICE', 'TRICK', 'THICK'], start: 'BRAVE', end: 'THICK', hints: ['Support for a weak joint', 'Follow an outline', 'In a ___ (very quickly)', 'Magic prank', 'Not thin'] }, leap: { min: 3, path: ['CLOUD', 'FLOUR', 'FLAIR', 'STAIR'], start: 'CLOUD', end: 'STAIR', hints: ['Baking powder', 'Natural style', 'One step of a flight'] } },
  { classic: { min: 6, path: ['SWING', 'SLING', 'CLING', 'CLUNG', 'CLUNK', 'CLUCK', 'CHUCK'], start: 'SWING', end: 'CHUCK', hints: ['Arm support', 'Hold on tight', 'Held on tight', 'Dull metallic thud', 'Sound a hen makes', 'Toss casually'] }, leap: { min: 3, path: ['FLAME', 'SLATE', 'SPITE', 'SPINY'], start: 'FLAME', end: 'SPINY', hints: ['Gray roofing rock', 'Petty ill will', 'Covered in prickles'] } },
  { classic: { min: 5, path: ['SNAIL', 'SNARL', 'SNARE', 'SHARE', 'SHORE', 'CHORE'], start: 'SNAIL', end: 'CHORE', hints: ['Angry growl', 'Animal trap', 'Split with others', 'Edge of the sea', 'Household task'] }, leap: { min: 3, path: ['GRAPE', 'BRACE', 'BLACK', 'CLICK'], start: 'GRAPE', end: 'CLICK', hints: ['Support for a weak joint', 'Darkest color', 'Mouse button sound'] } },
  { classic: { min: 6, path: ['SMITE', 'SPITE', 'SPICE', 'SLICE', 'SLICK', 'FLICK', 'FLOCK'], start: 'SMITE', end: 'FLOCK', hints: ['Petty ill will', 'Cinnamon, for one', 'Piece of pie', 'Smooth and glossy', 'Quick snap of a finger', 'Group of birds'] }, leap: { min: 3, path: ['FLICK', 'STICK', 'STEAK', 'SPEAR'], start: 'FLICK', end: 'SPEAR', hints: ['Twig', 'Cut of beef', 'Pointed weapon'] } },
  { classic: { min: 5, path: ['PLANK', 'BLANK', 'BLAND', 'BLEND', 'BLEED', 'BREED'], start: 'PLANK', end: 'BREED', hints: ['Empty space', 'Lacking flavor', 'Mix together', 'Lose blood', 'Kind of dog'] }, leap: { min: 3, path: ['TOAST', 'TRUST', 'TRUNK', 'BRINK'], start: 'TOAST', end: 'BRINK', hints: ['Firm belief', "Elephant's nose", 'The very edge'] } },
  { classic: { min: 7, path: ['GREAT', 'GREET', 'GREED', 'BREED', 'BLEED', 'BLEND', 'BLIND', 'BLINK'], start: 'GREAT', end: 'BLINK', hints: ['Say hello', 'Wanting too much', 'Kind of dog', 'Lose blood', 'Mix together', 'Unable to see', 'Shut and open your eyes'] }, leap: { min: 3, path: ['PHASE', 'PLACE', 'CLACK', 'BLOCK'], start: 'PHASE', end: 'BLOCK', hints: ['Location', 'Sharp knocking sound', 'Solid cube'] } },
  { classic: { min: 6, path: ['CLUCK', 'CLACK', 'SLACK', 'STACK', 'STALK', 'STALE', 'SHALE', 'SHAPE'], start: 'CLUCK', end: 'SHAPE', hints: ['Sharp knocking sound', 'Not tight', 'A neat pile', 'Plant stem', 'No longer fresh', 'Layered rock', 'Circle or square'] }, leap: { min: 3, path: ['CLUMP', 'CHAMP', 'SHAME', 'STAGE'], start: 'CLUMP', end: 'STAGE', hints: ['Winner', 'A guilty feeling', 'Actors perform on it'] } },
  { classic: { min: 6, path: ['PLANT', 'PLANE', 'PLATE', 'SLATE', 'STATE', 'STARE', 'SCARE', 'SCORE'], start: 'PLANT', end: 'SCORE', hints: ['Flying vehicle', 'Dinner dish', 'Gray roofing rock', 'Texas, for one', 'Look without blinking', 'Frighten', 'Points in a game'] }, leap: { min: 3, path: ['CHASE', 'CHEST', 'CRUST', 'FRUIT'], start: 'CHASE', end: 'FRUIT', hints: ['Treasure box', 'Edge of a pie', 'Apple or pear'] } },
  { classic: { min: 5, path: ['CHECK', 'CHUCK', 'CHUNK', 'CLUNK', 'CLUNG', 'CLING', 'SLING'], start: 'CHECK', end: 'SLING', hints: ['Toss casually', 'Thick piece', 'Dull metallic thud', 'Held on tight', 'Hold on tight', 'Arm support'] }, leap: { min: 3, path: ['GRAND', 'CRANK', 'CHALK', 'CHEEK'], start: 'GRAND', end: 'CHEEK', hints: ['Turning handle', 'Used on a blackboard', 'Side of the face'] } },
  { classic: { min: 6, path: ['CHICK', 'CHECK', 'CHEEK', 'CHEER', 'SHEER', 'SHEET', 'SLEET', 'FLEET'], start: 'CHICK', end: 'FLEET', hints: ['Look over', 'Side of the face', 'Shout of joy', 'Very steep', 'Bed cover', 'Icy rain', 'Group of ships'] }, leap: { min: 3, path: ['POISE', 'PRICE', 'CRIME', 'CRUMB'], start: 'POISE', end: 'CRUMB', hints: ['Cost', 'Lawbreaking act', 'Bit of bread'] } },
  { classic: { min: 6, path: ['CHAMP', 'CHIMP', 'CHIME', 'CRIME', 'PRIME', 'PRIDE', 'BRIDE'], start: 'CHAMP', end: 'BRIDE', hints: ['Small ape', 'Bell sound', 'Lawbreaking act', 'At its best', 'Satisfaction in success', 'She walks down the aisle'] }, leap: { min: 3, path: ['CHECK', 'CHUNK', 'COUNT', 'TAUNT'], start: 'CHECK', end: 'TAUNT', hints: ['Thick piece', 'Add up', 'Mock'] } },
  { classic: { min: 6, path: ['GLIDE', 'GLADE', 'GRADE', 'GRATE', 'CRATE', 'CRANE', 'CRANK'], start: 'GLIDE', end: 'CRANK', hints: ['Open space in a forest', 'School mark', 'Shred cheese', 'Wooden box', 'Lifting machine', 'Turning handle'] }, leap: { min: 3, path: ['BLOOD', 'BLAND', 'BEARD', 'YEARN'], start: 'BLOOD', end: 'YEARN', hints: ['Lacking flavor', 'Chin hair', 'Long for'] } },
  { classic: { min: 5, path: ['BLIND', 'BLINK', 'BRINK', 'BRICK', 'TRICK', 'TRUCK'], start: 'BLIND', end: 'TRUCK', hints: ['Shut and open your eyes', 'The very edge', 'Building block', 'Magic prank', 'Big road vehicle'] }, leap: { min: 3, path: ['PLANK', 'SLACK', 'STOCK', 'STORY'], start: 'PLANK', end: 'STORY', hints: ['Not tight', 'Soup base', 'A tale'] } },
  { classic: { min: 6, path: ['FLICK', 'SLICK', 'SLICE', 'SPICE', 'SPINE', 'SHINE', 'SHONE'], start: 'FLICK', end: 'SHONE', hints: ['Smooth and glossy', 'Piece of pie', 'Cinnamon, for one', 'Backbone', 'Give off light', 'Gave off light'] }, leap: { min: 3, path: ['FRONT', 'FLOAT', 'FLOCK', 'CLUCK'], start: 'FRONT', end: 'CLUCK', hints: ['Stay on water', 'Group of birds', 'Sound a hen makes'] } },
  { classic: { min: 6, path: ['BRINK', 'BLINK', 'BLANK', 'PLANK', 'PLANE', 'PLATE', 'SLATE', 'STATE'], start: 'BRINK', end: 'STATE', hints: ['Shut and open your eyes', 'Empty space', 'Wooden board', 'Flying vehicle', 'Dinner dish', 'Gray roofing rock', 'Texas, for one'] }, leap: { min: 3, path: ['GLASS', 'FLASH', 'FRESH', 'FROTH'], start: 'GLASS', end: 'FROTH', hints: ['Burst of light', 'Just picked', 'Foam'] } },
  { classic: { min: 7, path: ['CLUNG', 'CLUNK', 'CLUCK', 'CLACK', 'CRACK', 'TRACK', 'TRACE', 'TRADE'], start: 'CLUNG', end: 'TRADE', hints: ['Dull metallic thud', 'Sound a hen makes', 'Sharp knocking sound', 'Thin break', 'Path for runners', 'Follow an outline', 'Swap goods'] }, leap: { min: 3, path: ['SHUNT', 'STUNK', 'STEAK', 'FREAK'], start: 'SHUNT', end: 'FREAK', hints: ['Smelled bad', 'Cut of beef', 'Very unusual event'] } },
  { classic: { min: 6, path: ['WHITE', 'WHILE', 'WHALE', 'SHALE', 'SHARE', 'SNARE', 'SNARL'], start: 'WHITE', end: 'SNARL', hints: ['During the time that', 'Largest sea animal', 'Layered rock', 'Split with others', 'Animal trap', 'Angry growl'] }, leap: { min: 3, path: ['SHAME', 'BLAME', 'BLANK', 'BLIND'], start: 'SHAME', end: 'BLIND', hints: ['Point the finger at', 'Empty space', 'Unable to see'] } },
  { classic: { min: 5, path: ['GREET', 'GREED', 'BREED', 'BLEED', 'BLEND', 'BLAND'], start: 'GREET', end: 'BLAND', hints: ['Wanting too much', 'Kind of dog', 'Lose blood', 'Mix together', 'Lacking flavor'] }, leap: { min: 3, path: ['GRIME', 'GRATE', 'STATE', 'STALK'], start: 'GRIME', end: 'STALK', hints: ['Shred cheese', 'Texas, for one', 'Plant stem'] } },
  { classic: { min: 7, path: ['STOCK', 'STACK', 'SLACK', 'BLACK', 'BLANK', 'BLAND', 'BRAND', 'GRAND'], start: 'STOCK', end: 'GRAND', hints: ['A neat pile', 'Not tight', 'Darkest color', 'Empty space', 'Lacking flavor', 'Product name', 'Magnificent'] }, leap: { min: 3, path: ['SLACK', 'BLOCK', 'BLOOM', 'GROOM'], start: 'SLACK', end: 'GROOM', hints: ['Solid cube', 'Flower open', 'He marries the bride'] } },
  { classic: { min: 6, path: ['PHONE', 'SHONE', 'SHINE', 'THINE', 'THINK', 'THICK', 'TRICK', 'TRACK'], start: 'PHONE', end: 'TRACK', hints: ['Gave off light', 'Give off light', 'Yours, long ago', 'Use your brain', 'Not thin', 'Magic prank', 'Path for runners'] }, leap: { min: 3, path: ['CHESS', 'CHASE', 'CHAIN', 'BRAIN'], start: 'CHESS', end: 'BRAIN', hints: ['Run after', 'Linked rings', 'Thinking organ'] } },
  { classic: { min: 6, path: ['SPINE', 'SPICE', 'SLICE', 'SLICK', 'CLICK', 'CLACK', 'CRACK'], start: 'SPINE', end: 'CRACK', hints: ['Cinnamon, for one', 'Piece of pie', 'Smooth and glossy', 'Mouse button sound', 'Sharp knocking sound', 'Thin break'] }, leap: { min: 3, path: ['PLANT', 'PLACE', 'GLADE', 'GUIDE'], start: 'PLANT', end: 'GUIDE', hints: ['Location', 'Open space in a forest', 'One who shows the way'] } },
  { classic: { min: 7, path: ['STORK', 'STORE', 'STARE', 'STATE', 'SLATE', 'PLATE', 'PLACE', 'PEACE'], start: 'STORK', end: 'PEACE', hints: ['Shop', 'Look without blinking', 'Texas, for one', 'Gray roofing rock', 'Dinner dish', 'Location', 'Calm without war'] }, leap: { min: 3, path: ['CRESS', 'CRUST', 'COUNT', 'POUND'], start: 'CRESS', end: 'POUND', hints: ['Edge of a pie', 'Add up', 'Sixteen ounces'] } },
  { classic: { min: 5, path: ['STICK', 'STACK', 'STALK', 'STALE', 'SHALE', 'WHALE'], start: 'STICK', end: 'WHALE', hints: ['A neat pile', 'Plant stem', 'No longer fresh', 'Layered rock', 'Largest sea animal'] }, leap: { min: 3, path: ['CHALK', 'SHARK', 'SHOOK', 'SWOON'], start: 'CHALK', end: 'SWOON', hints: ['Ocean hunter', 'Trembled', 'Faint'] } },
  { classic: { min: 5, path: ['SPARK', 'SHARK', 'SHARE', 'SHIRE', 'SHINE', 'THINE'], start: 'SPARK', end: 'THINE', hints: ['Ocean hunter', 'Split with others', 'Rural county', 'Give off light', 'Yours, long ago'] }, leap: { min: 3, path: ['PLATE', 'GRATE', 'GRAIN', 'GROWN'], start: 'PLATE', end: 'GROWN', hints: ['Shred cheese', 'Wheat or rice', 'Fully developed'] } },
  { classic: { min: 7, path: ['TRUNK', 'TRUCK', 'TRACK', 'TRACE', 'GRACE', 'GRADE', 'GLADE', 'BLADE'], start: 'TRUNK', end: 'BLADE', hints: ['Big road vehicle', 'Path for runners', 'Follow an outline', 'Elegance', 'School mark', 'Open space in a forest', 'Cutting edge'] }, leap: { min: 3, path: ['DREAD', 'BREAK', 'BRINK', 'THINK'], start: 'DREAD', end: 'THINK', hints: ['Smash', 'The very edge', 'Use your brain'] } },
  { classic: { min: 6, path: ['SHEER', 'CHEER', 'CHEEK', 'CHECK', 'CHUCK', 'CHUNK', 'CLUNK'], start: 'SHEER', end: 'CLUNK', hints: ['Shout of joy', 'Side of the face', 'Look over', 'Toss casually', 'Thick piece', 'Dull metallic thud'] }, leap: { min: 3, path: ['BREAK', 'BROOK', 'SHOOK', 'SHOUT'], start: 'BREAK', end: 'SHOUT', hints: ['Small stream', 'Trembled', 'Yell'] } },
  { classic: { min: 6, path: ['GRATE', 'CRATE', 'CRANE', 'CRANK', 'CRACK', 'CLACK', 'BLACK', 'BLOCK'], start: 'GRATE', end: 'BLOCK', hints: ['Wooden box', 'Lifting machine', 'Turning handle', 'Thin break', 'Sharp knocking sound', 'Darkest color', 'Solid cube'] }, leap: { min: 3, path: ['BROOK', 'BROTH', 'BRASH', 'FLASH'], start: 'BROOK', end: 'FLASH', hints: ['Thin soup', 'Bold and rude', 'Burst of light'] } },
  { classic: { min: 6, path: ['CHORD', 'CHORE', 'SHORE', 'SHARE', 'STARE', 'STATE', 'SLATE'], start: 'CHORD', end: 'SLATE', hints: ['Household task', 'Edge of the sea', 'Split with others', 'Look without blinking', 'Texas, for one', 'Gray roofing rock'] }, leap: { min: 3, path: ['CRUSH', 'CLASH', 'FLESH', 'FLEET'], start: 'CRUSH', end: 'FLEET', hints: ['Conflict', 'Soft part under skin', 'Group of ships'] } },
  { classic: { min: 6, path: ['STALK', 'STACK', 'SLACK', 'BLACK', 'BLANK', 'BLINK', 'BRINK', 'BRING'], start: 'STALK', end: 'BRING', hints: ['A neat pile', 'Not tight', 'Darkest color', 'Empty space', 'Shut and open your eyes', 'The very edge', 'Carry here'] }, leap: { min: 3, path: ['DRESS', 'FRESH', 'FROST', 'FLOAT'], start: 'DRESS', end: 'FLOAT', hints: ['Just picked', 'Icy coating', 'Stay on water'] } },
  { classic: { min: 6, path: ['GUIDE', 'GLIDE', 'SLIDE', 'SLICE', 'SLICK', 'CLICK', 'CLACK'], start: 'GUIDE', end: 'CLACK', hints: ['Move smoothly', 'Playground chute', 'Piece of pie', 'Smooth and glossy', 'Mouse button sound', 'Sharp knocking sound'] }, leap: { min: 3, path: ['CLOWN', 'BROWN', 'GROAN', 'GREAT'], start: 'CLOWN', end: 'GREAT', hints: ['Color of chocolate', 'Low sound of pain', 'Very good'] } },
  { classic: { min: 5, path: ['WHINE', 'SHINE', 'SHIRE', 'SHORE', 'STORE', 'STORM'], start: 'WHINE', end: 'STORM', hints: ['Give off light', 'Rural county', 'Edge of the sea', 'Shop', 'Thunder and rain'] }, leap: { min: 3, path: ['CLASH', 'BRASH', 'BRAND', 'BRING'], start: 'CLASH', end: 'BRING', hints: ['Bold and rude', 'Product name', 'Carry here'] } },
  { classic: { min: 5, path: ['SLICK', 'SLICE', 'SLIDE', 'GLIDE', 'GLADE', 'GRADE'], start: 'SLICK', end: 'GRADE', hints: ['Piece of pie', 'Playground chute', 'Move smoothly', 'Open space in a forest', 'School mark'] }, leap: { min: 3, path: ['PRIME', 'PRINT', 'SAINT', 'HAUNT'], start: 'PRIME', end: 'HAUNT', hints: ['Produce on paper', 'Holy person', 'Visit as a ghost'] } },
  { classic: { min: 6, path: ['BLEED', 'BLEND', 'BLIND', 'BLINK', 'BRINK', 'BRICK', 'TRICK'], start: 'BLEED', end: 'TRICK', hints: ['Mix together', 'Unable to see', 'Shut and open your eyes', 'The very edge', 'Building block', 'Magic prank'] }, leap: { min: 3, path: ['TREND', 'BLEND', 'BLINK', 'SLICK'], start: 'TREND', end: 'SLICK', hints: ['Mix together', 'Shut and open your eyes', 'Smooth and glossy'] } },
  { classic: { min: 5, path: ['PLATE', 'PLANE', 'PLANK', 'BLANK', 'BLINK', 'BRINK', 'DRINK'], start: 'PLATE', end: 'DRINK', hints: ['Flying vehicle', 'Wooden board', 'Empty space', 'Shut and open your eyes', 'The very edge', 'Sip a beverage'] }, leap: { min: 3, path: ['MOUNT', 'SHUNT', 'SHINE', 'SLIDE'], start: 'MOUNT', end: 'SLIDE', hints: ['Move aside', 'Give off light', 'Playground chute'] } },
  { classic: { min: 6, path: ['PLACE', 'PLATE', 'SLATE', 'STATE', 'STARE', 'STORE', 'STORY'], start: 'PLACE', end: 'STORY', hints: ['Dinner dish', 'Gray roofing rock', 'Texas, for one', 'Look without blinking', 'Shop', 'A tale'] }, leap: { min: 3, path: ['CHEAT', 'SHEET', 'SHOOT', 'SPOON'], start: 'CHEAT', end: 'SPOON', hints: ['Bed cover', 'Take aim', 'Soup utensil'] } },
  { classic: { min: 5, path: ['THINK', 'THINE', 'SHINE', 'SHIRE', 'SHARE', 'SCARE'], start: 'THINK', end: 'SCARE', hints: ['Yours, long ago', 'Give off light', 'Rural county', 'Split with others', 'Frighten'] }, leap: { min: 3, path: ['BOUND', 'BLAND', 'BLAME', 'FRAME'], start: 'BOUND', end: 'FRAME', hints: ['Lacking flavor', 'Point the finger at', 'Picture border'] } },
];

const EST_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

function getEstParts(dateObj) {
  const map = {};
  for (const p of EST_FMT.formatToParts(dateObj)) {
    if (p.type !== 'literal') map[p.type] = Number(p.value);
  }
  return {
    year: map.year,
    month: map.month - 1,
    day: map.day,
    hour: map.hour % 24,
    minute: map.minute,
    second: map.second,
  };
}

function toDayKeyFromYMD(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function dayNumFromYMD(year, month, day) {
  return Math.floor(Date.UTC(year, month, day) / 86400000);
}

function ymdFromDayNum(dayNum) {
  const d = new Date(dayNum * 86400000);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate(), weekday: d.getUTCDay() };
}

function buildDailyScheduleEst(nowDate, count = 7) {
  const estNow = getEstParts(nowDate);
  const todayDayNum = dayNumFromYMD(estNow.year, estNow.month, estNow.day);
  return Array.from({ length: count }, (_, offset) => {
    const dNum = todayDayNum - offset;
    const { year, month, day, weekday } = ymdFromDayNum(dNum);
    const dayIndex = Math.max(0, dNum - EST_EPOCH_DAY_NUM);
    const bank = PUZZLE_BANK[dayIndex % PUZZLE_BANK.length];
    return {
      key: toDayKeyFromYMD(year, month, day),
      dayNum: dNum,
      year,
      month,
      dayOfMonth: day,
      short: `${MONTH_NAMES[month].slice(0, 3)} ${day}`,
      date: `${MONTH_NAMES[month].slice(0, 3)} ${day}, ${year}`,
      day: WEEKDAYS[weekday],
      available: true,
      classic: bank.classic,
      leap: bank.leap,
    };
  });
}

function msUntilNextEstMidnight(nowDate) {
  const est = getEstParts(nowDate);
  const secsSinceMidnight = est.hour * 3600 + est.minute * 60 + est.second;
  const remainingMs = (86400 - secsSinceMidnight) * 1000 - nowDate.getMilliseconds() + 500;
  return Math.max(1000, remainingMs);
}

const KEY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['SUBMIT', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL'],
];

const THEMES = {
  dark: { bg: '#12151C', surface: '#1C222D', text: '#F8F8F8', subText: '#8E99A8', border: '#343D4B', activeBorder: '#C7CFD9', bannerBg: '#1C222D', keyBg: '#3A4352' },
  light: { bg: '#F8FAFC', surface: '#FFFFFF', text: '#121213', subText: '#5F6B7A', border: '#D3D6DA', activeBorder: '#121213', bannerBg: '#FFFFFF', keyBg: '#D3D6DA' },
};

function countMatches(a, b) {
  let n = 0;
  for (let i = 0; i < 5; i++) if (a[i] === b[i]) n++;
  return n;
}

// ---- Adaptive hints ----
function countDiff(a, b) {
  let n = 0;
  for (let i = 0; i < 5; i++) if (a[i] !== b[i]) n++;
  return n;
}

function neighbors(word, changes, words) {
  const out = [];
  if (changes === 1) {
    for (let i = 0; i < 5; i++) {
      for (let c = 65; c <= 90; c++) {
        const w = word.slice(0, i) + String.fromCharCode(c) + word.slice(i + 1);
        if (w !== word && words.has(w)) out.push(w);
      }
    }
  } else {
    for (const w of words) if (countDiff(word, w) === changes) out.push(w);
  }
  return out;
}

// Searches from both ends. Returns the next word on a shortest route, or null.
function findNextWord(from, to, changes, maxSteps, words) {
  const dict = new Set(words).add(to);
  const a = { seen: new Map([[from, null]]), frontier: [from] };
  const b = { seen: new Map([[to, null]]), frontier: [to] };
  for (let steps = 0; steps < maxSteps; steps++) {
    const side = a.frontier.length <= b.frontier.length ? a : b;
    const other = side === a ? b : a;
    const next = [];
    for (const word of side.frontier) {
      for (const w of neighbors(word, changes, dict)) {
        if (side.seen.has(w)) continue;
        side.seen.set(w, word);
        if (other.seen.has(w)) {
          if (a.seen.get(w) === null) return b.seen.get(w);
          let cur = w;
          while (a.seen.get(cur) !== from && a.seen.get(cur) !== null) cur = a.seen.get(cur);
          return cur;
        }
        next.push(w);
      }
    }
    if (!next.length) return null;
    side.frontier = next;
  }
  return null;
}

function getAdaptiveHint(puzzle, current, triesLeft, changes, words) {
  const { path, hints } = puzzle;
  // 1 & 2: use a written clue if the player is on the route, or one move from it.
  const at = path.indexOf(current);
  for (let j = path.length - 1; j > 0; j--) {
    const movesNeeded = 1 + (path.length - 1 - j);
    const reachable = at >= 0 ? j === at + 1 : countDiff(current, path[j]) === changes;
    if (reachable && movesNeeded <= triesLeft) return `Hint: ${hints[j - 1]}`;
  }
  // 3: otherwise work out a new route from the player's word.
  const next = findNextWord(current, puzzle.end, changes, triesLeft, words);
  if (!next) return `No route to ${puzzle.end} in ${triesLeft} ${triesLeft === 1 ? 'try' : 'tries'} from here.`;
  const spots = [0, 1, 2, 3, 4].filter((i) => next[i] !== current[i]);
  if (spots.length === 1) return `Hint: change letter ${spots[0] + 1} to ${next[spots[0]]}.`;
  return `Hint: change letters ${spots[0] + 1} and ${spots[1] + 1}. Letter ${spots[0] + 1} becomes ${next[spots[0]]}.`;
}

function getSolveLabel(moves, min) {
  if (moves <= min) return 'Brilliant solve';
  if (moves <= min + 2) return 'Good solve';
  return 'Clutch solve';
}

function getWinPhrase(moves, min) {
  return `${getSolveLabel(moves, min)}! ${moves} tries (fewest possible: ${min}).`;
}

function ArsiLogo() {
  return (
    <View style={styles.logoWrap}>
      <Image source={require('./assets/header.png')} style={styles.logoImage} resizeMode="contain" accessibilityLabel="ARSI Daily Word Puzzles" />
    </View>
  );
}

// Line icons. The colour is passed in, so they follow light and dark mode.
const ICONS = {
  back: ['M19 12H5M12 19l-7-7 7-7'],
  home: ['M3 10.5 12 3l9 7.500V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'],
  bulb: ['M9 18h6M10 22h4M9 15c-1.8-1.3-3-3.400-3-6a6 6 0 0 1 12 0c0 2.600-1.200 4.700-3 6z'],
  help: ['M9.100 9a3 3 0 0 1 5.800 1c0 2-3 2.300-3 4M12 17.500h.01', [12, 12, 10]],
  stats: ['M3 15h5v6H3zM9.500 9h5v12h-5zM16 3h5v18h-5z'],
  settings: ['M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z', [12, 12, 3]],
  medal: ['M6 3h12l-6 8zM9 3l5 6.500', [12, 16, 5]],
  crown: ['M3 6l5 4.500L12 4l4 6.500L21 6l-2 11H5zM5 21h14'],
  target: ['M12 12l8-8', [12, 12, 10], [12, 12, 6], [12, 12, 2]],
  calendar: ['M4 5h16v16H4zM4 10h16M8 3v4M16 3v4'],
  lock: ['M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 13v5M9.500 15.500h5'],
};

function Icon({ name, color, size = 24 }) {
  const [d, ...circles] = ICONS[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={d} />
      {circles.map(([cx, cy, r]) => <Circle key={r} cx={cx} cy={cy} r={r} />)}
    </Svg>
  );
}

// Same 37px grid as the WordBridge icon: 11px cells with 2px gaps.
function LeapIcon() {
  const filled = [[0, 0], [0, 13], [0, 26], [13, 26], [26, 26]];
  return (
    <Svg width={37} height={37} viewBox="0 0 37 37">
      {filled.map(([x, y]) => <Rect key={`s${x}_${y}`} x={x} y={y + 1.5} width={11} height={10} rx={2} fill="rgba(15, 36, 71, 0.18)" />)}
      {filled.map(([x, y]) => <Rect key={`${x}_${y}`} x={x} y={y} width={11} height={11} rx={2} fill={BRAND.blue} />)}
      <Rect x={13.75} y={13.75} width={9.5} height={9.5} rx={1.5} fill="none" stroke={BRAND.blue} strokeWidth={1.5} />
      <Path d="M14 5C25 5 31.5 11 31.5 22M27.5 18L31.5 22.5L35.5 18" fill="none" stroke={BRAND.blue} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function GridIcon({ size, isGreenCell }) {
  const cells = Array.from({ length: size * size });
  const cellPx = size === 3 ? 11 : 8;
  return (
    <View style={{ width: size * (cellPx + 2) - 2, flexDirection: 'row', flexWrap: 'wrap', gap: 2 }}>
      {cells.map((_, idx) => {
        const r = Math.floor(idx / size);
        const c = idx % size;
        const filled = isGreenCell(r, c, idx);
        return <View key={idx} style={{ width: cellPx, height: cellPx, borderRadius: 2, backgroundColor: filled ? BRAND.blue : 'transparent', borderWidth: 1.5, borderColor: BRAND.blue, boxShadow: filled ? '0px 2px 3px rgba(15, 36, 71, 0.22)' : undefined }} />;
      })}
    </View>
  );
}

function playPopSound() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx(), osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.055);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.065);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.07);
    } catch (_) {}
  } else {
    try { Vibration.vibrate(10); } catch (_) {}
  }
}
// Spoiler-free: the squares count tries only, never letters or positions.
function buildShareText({ title, date, start, end, tries, maxTries, min, won }) {
  const meter = (won ? '🟦' : '🟥').repeat(tries) + '⬜'.repeat(maxTries - tries);
  const result = won ? `🏆 ${getSolveLabel(tries, min)}! (${tries}/${min})` : `💪 Valiant effort! (X/${min})`;
  return [
    'ARSI DAILY WORD PUZZLES',
    `${title} · ${date}`,
    `${start} → ${end}`,
    result,
    meter,
    'How did you do?',
  ].join('\n');
}

function ExampleRow({ word, mark, color, caption, textColor, borderColor }) {
  return (
    <View style={styles.exampleBlock}>
      <View style={styles.exampleRow}>
        {word.split('').map((ch, i) => {
          const on = mark.includes(i);
          return (
            <View key={i} style={[styles.exampleTile, { borderColor: on ? color : borderColor, backgroundColor: on ? color : 'transparent' }]}>
              <Text style={[styles.exampleLetter, on ? { color: color === LIGHT_BLUE ? '#121213' : '#FFFFFF' } : textColor]}>{ch}</Text>
            </View>
          );
        })}
      </View>
      <Text style={[styles.howText, textColor]}>{caption}</Text>
    </View>
  );
}

function HowToPlay({ theme }) {
  const textColor = { color: theme.text };
  const row = { textColor, borderColor: theme.border };
  return (
    <View>
      <Text style={[styles.howTitle, textColor]}>How to Play</Text>
      <Text style={[styles.howLead, textColor]}>Build a bridge from the start word to the end word, one real five-letter word at a time.</Text>

      <View style={styles.howHeadingRow}><GridIcon size={3} isGreenCell={(r, c) => r >= c} /><Text style={[styles.howHeadingText, textColor]}>WordBridge · 8 tries</Text></View>
      <Text style={[styles.howText, textColor]}>Change exactly one letter each step. Letters stay in place.</Text>
      <ExampleRow {...row} word="HOUSE" mark={[]} color={LIGHT_BLUE} caption="You are here." />
      <ExampleRow {...row} word="MOUSE" mark={[0]} color={LIGHT_BLUE} caption="Blue shows the letter you changed: H became M." />

      <View style={styles.howHeadingRow}><LeapIcon /><Text style={[styles.howHeadingText, textColor]}>WordBridge Leap · 6 tries</Text></View>
      <Text style={[styles.howText, textColor]}>Change exactly two letters each step.</Text>
      <ExampleRow {...row} word="HOUSE" mark={[]} color={LIGHT_BLUE} caption="You are here." />
      <ExampleRow {...row} word="MOOSE" mark={[0, 2]} color={LIGHT_BLUE} caption="H became M and U became O." />

      <View style={styles.howHeadingRow}><Icon name="target" color={theme.text} size={30} /><Text style={[styles.howHeadingText, textColor]}>Reaching the end</Text></View>
      <ExampleRow {...row} word="MOUSE" mark={[0, 1, 3, 4]} color={BRAND.blue} caption="If the end word is MOOSE, darker blue letters already match it." />

      <View style={styles.howHeadingRow}><Icon name="bulb" color={theme.text} size={22} /><Text style={[styles.howText, styles.howTip, textColor]}>Stuck? Tap the bulb for a hint.</Text></View>
      <View style={styles.howHeadingRow}><Icon name="calendar" color={theme.text} size={22} /><Text style={[styles.howText, styles.howTip, textColor]}>New puzzles arrive daily at midnight Eastern time.</Text></View>
    </View>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ Nunito_800ExtraBold });
  const { width, height } = useWindowDimensions();
  const [nowDate, setNowDate] = useState(() => new Date());
  const [screen, setScreen] = useState('HOME');
  const [selectedDay, setSelectedDay] = useState(0);
  const [gameMode, setGameMode] = useState('classic');
  const [rows, setRows] = useState([]);
  const [currentInput, setCurrentInput] = useState('');
  const [status, setStatus] = useState('PLAYING');
  const [bannerMsg, setBannerMsg] = useState('');
  const [bannerType, setBannerType] = useState('info');
  const [gameDarkMode, setGameDarkMode] = useState(false);
  const [archiveMode, setArchiveMode] = useState(null);
  const [monthOffset, setMonthOffset] = useState(0);
  const [endModalOpen, setEndModalOpen] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [acceptedRowIdx, setAcceptedRowIdx] = useState(-1);
  const words = WORDS;
  const [stats, setStats] = useState({ solved: 0, moves: 0, best: 0 });
  const [completed, setCompleted] = useState({});
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setNowDate(new Date());
      setSelectedDay(0);
    }, msUntilNextEstMidnight(nowDate));
    return () => clearTimeout(timer);
  }, [nowDate]);

  const [drafts, setDrafts] = useState({});

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const saved = JSON.parse(raw);
        if (saved.completed && typeof saved.completed === 'object') setCompleted(saved.completed);
        if (saved.drafts && typeof saved.drafts === 'object') setDrafts(saved.drafts);
        if (saved.stats && typeof saved.stats === 'object') {
          setStats({
            solved: Number(saved.stats.solved) || 0,
            moves: Number(saved.stats.moves) || 0,
            best: Number(saved.stats.best) || 0,
          });
        }
        if (typeof saved.gameDarkMode === 'boolean') setGameDarkMode(saved.gameDarkMode);
      })
      .catch(() => {})
      .finally(() => { if (active) setStorageReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ completed, drafts, stats, gameDarkMode })).catch(() => {});
  }, [completed, drafts, stats, gameDarkMode, storageReady]);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const popAnims = useRef([0, 1, 2, 3, 4].map(() => new Animated.Value(1))).current;
  const acceptAnims = useRef([0, 1, 2, 3, 4].map(() => new Animated.Value(0))).current;
  const confettiPieces = useRef(
    Array.from({ length: 30 }).map((_, i) => ({
      id: i, leftPct: (i * 17 + 5) % 94, color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      size: 8 + (i % 3) * 3, delay: (i % 10) * 80, duration: 1900 + (i % 5) * 300,
      fallY: new Animated.Value(-40), driftX: new Animated.Value(0), rotate: new Animated.Value(0),
      driftTarget: (i % 2 === 0 ? 1 : -1) * (20 + (i % 4) * 12),
    }))
  ).current;

  const today = getEstParts(nowDate);
  const daysSinceStart = dayNumFromYMD(today.year, today.month, today.day) - EST_EPOCH_DAY_NUM + 1;
  const dailySchedule = buildDailyScheduleEst(nowDate, Math.max(7, daysSinceStart));
  const isGameScreen = screen !== 'HOME';
  const theme = isGameScreen && gameDarkMode ? THEMES.dark : THEMES.light;
  const dayData = dailySchedule[selectedDay] || dailySchedule[0];
  const isLeap = gameMode === 'leap';
  const puzzle = isLeap ? dayData.leap : dayData.classic;
  const maxTries = isLeap ? 6 : 8;
  const requiredMatches = isLeap ? 3 : 4;
  const previousWord = rows.length > 0 ? rows[rows.length - 1] : puzzle.start;
  const gap = 5;
  const widthSize = Math.floor((Math.min(width - 84, 260) - gap * 4) / 5);
  const tileSize = Math.max(30, Math.min(widthSize, Math.floor((height - 420) / 7)));

  // Phone back button: sub-pages go to the puzzle, the puzzle goes home, home closes the app.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'HOME') return false;
      setScreen(screen === 'GAME' ? 'HOME' : 'GAME');
      return true;
    });
    return () => subscription.remove();
  }, [screen]);

  // Shows 5 rows; moves up when the 4th try begins.
  const boardRef = useRef(null);
  const scrollBoard = () => {
    const first = Math.max(0, Math.min(status === 'PLAYING' ? rows.length - 2 : rows.length - 5, maxTries - 5));
    boardRef.current?.scrollTo({ y: first * (tileSize + gap), animated: true });
  };
  useEffect(scrollBoard, [rows.length, tileSize, screen]);

  const triggerPop = (idx) => {
    popAnims[idx].setValue(1);
    Animated.sequence([
      Animated.timing(popAnims[idx], { toValue: 1.15, duration: 60, useNativeDriver: true }),
      Animated.timing(popAnims[idx], { toValue: 1, duration: 70, useNativeDriver: true }),
    ]).start();
  };
  const triggerAcceptWave = (rowIdx) => {
    setAcceptedRowIdx(rowIdx);
    acceptAnims.forEach((a) => a.setValue(0));
    Animated.stagger(60, acceptAnims.map((a) => Animated.sequence([
      Animated.timing(a, { toValue: -9, duration: 100, useNativeDriver: true }),
      Animated.timing(a, { toValue: 0, duration: 120, useNativeDriver: true }),
    ]))).start(() => setAcceptedRowIdx(-1));
  };
  const triggerWobble = () => {
    shakeAnim.setValue(0);
    Animated.sequence([-10, 10, -8, 8, 0].map((v) => Animated.timing(shakeAnim, { toValue: v, duration: 48, useNativeDriver: true }))).start();
  };
  const triggerConfetti = () => {
    setShowConfetti(true);
    confettiPieces.forEach((p) => { p.fallY.setValue(-40); p.driftX.setValue(0); p.rotate.setValue(0); });
    Animated.parallel(
      confettiPieces.map((p) => Animated.sequence([
        Animated.delay(p.delay),
        Animated.parallel([
          Animated.timing(p.fallY, { toValue: height + 80, duration: p.duration, useNativeDriver: true }),
          Animated.timing(p.driftX, { toValue: p.driftTarget, duration: p.duration, useNativeDriver: true }),
          Animated.timing(p.rotate, { toValue: 1, duration: p.duration, useNativeDriver: true }),
        ]),
      ]))
    ).start(() => setShowConfetti(false));
  };

  const showBanner = (msg, type = 'info') => { setBannerMsg(msg); setBannerType(type); };
  const fail = (msg) => { showBanner(msg, 'error'); triggerWobble(); };

  const launchGame = (mode, dayIdx) => {
    setArchiveMode(null); setGameMode(mode); setSelectedDay(dayIdx);
    const saved = completed[`${mode}_${dailySchedule[dayIdx].key}`];
    setCurrentInput('');
    if (saved && saved.rows) {
      setRows(saved.rows); setStatus(saved.lost ? 'LOST' : 'WON');
      showBanner(saved.lost ? 'Out of tries. Practice makes perfect!' : `${saved.label}!`, saved.lost ? 'error' : 'success');
    } else {
      setRows(drafts[`${mode}_${dailySchedule[dayIdx].key}`] || []); setStatus('PLAYING'); setBannerMsg('');
    }
    setEndModalOpen(false); setShowConfetti(false); setScreen('GAME');
  };
  const handleHint = () => {
    if (status !== 'PLAYING') return;
    showBanner(getAdaptiveHint(puzzle, previousWord, maxTries - rows.length, isLeap ? 2 : 1, words), 'info');
  };
  const handleSubmit = () => {
    if (status !== 'PLAYING') { setScreen('HOME'); return; }
    const guess = currentInput;
    if (guess.length !== 5) { fail('Enter 5 letters.'); return; }
    if (!words.has(guess) && guess !== puzzle.end) { fail('Not in word list.'); return; }
    if (countMatches(previousWord, guess) !== requiredMatches) {
      fail(isLeap ? 'Change two letters at a time.' : 'Change one letter at a time.'); return;
    }
    const nextRows = [...rows, guess];
    setRows(nextRows); setCurrentInput(''); setDrafts((prev) => ({ ...prev, [`${gameMode}_${dayData.key}`]: nextRows })); triggerAcceptWave(nextRows.length - 1);
    if (guess === puzzle.end) {
      const n = nextRows.length, label = getSolveLabel(n, puzzle.min);
      setStatus('WON');
      if (!completed[`${gameMode}_${dayData.key}`]) setStats((s) => ({ solved: s.solved + 1, moves: s.moves + n, best: s.best ? Math.min(s.best, n) : n }));
      setCompleted((prev) => ({ ...prev, [`${gameMode}_${dayData.key}`]: { moves: n, label, rows: nextRows } }));
      showBanner(`${label}!`, 'success');
      triggerConfetti();
      setTimeout(() => setEndModalOpen(true), 800);
      return;
    }
    if (nextRows.length >= maxTries) {
      setStatus('LOST');
      setCompleted((prev) => ({ ...prev, [`${gameMode}_${dayData.key}`]: { moves: nextRows.length, label: 'Valiant effort', lost: true, rows: nextRows } }));
      showBanner('Out of tries. Practice makes perfect!', 'error');
      setTimeout(() => setEndModalOpen(true), 600);
      return;
    }
    showBanner('');
  };
  const handleKeyPress = (key) => {
    if (key === 'SUBMIT') { handleSubmit(); return; }
    if (status !== 'PLAYING') return;
    if (bannerType === 'error') setBannerMsg('');
    if (key === 'DEL') { setCurrentInput((p) => p.slice(0, -1)); return; }
    if (currentInput.length < 5) { triggerPop(currentInput.length); setCurrentInput((p) => p + key); playPopSound(); }
  };
  const handleShare = () => {
    Share.share({ message: buildShareText({
      title: isLeap ? 'WordBridge Leap' : 'WordBridge', date: dayData.date,
      start: puzzle.start, end: puzzle.end, tries: rows.length, maxTries, min: puzzle.min, won: status === 'WON',
    }) }).catch(() => {});
  };
  const renderRow = (word, opts = {}) => {
    const { compareWord, isActive = false, isSubmitted = false, isGiven = false, rowIndex = -2 } = opts;
    const isAccepted = rowIndex === acceptedRowIdx;
    const rowContent = (
      <View style={[styles.row, { gap }]}>
        {word.padEnd(5, ' ').split('').map((ch, i) => {
          const isGreen = isSubmitted && ch === puzzle.end[i];
          const isChanged = Boolean(compareWord) && ch !== ' ' && ch !== compareWord[i];
          const fill = isGiven ? (gameDarkMode ? '#4B4B4F' : '#E3E5E8') : isGreen ? BRAND.blue : isChanged ? LIGHT_BLUE : 'transparent';
          return (
            <Animated.View key={i} style={[styles.tile, {
              width: tileSize, height: tileSize, backgroundColor: fill,
              borderColor: fill !== 'transparent' ? fill : isActive ? theme.activeBorder : theme.border,
              transform: [{ translateY: isAccepted ? acceptAnims[i] : 0 }, { scale: isActive ? popAnims[i] : 1 }],
            }]}>
              <Text style={[styles.tileText, fontsLoaded && styles.tileFont, { color: isGreen ? '#FFFFFF' : isChanged ? '#121213' : theme.text }]}>{ch.trim()}</Text>
            </Animated.View>
          );
        })}
      </View>
    );
    return isActive ? <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>{rowContent}</Animated.View> : rowContent;
  };
  const topPad = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 4 : 4;
  const average = stats.solved ? (stats.moves / stats.solved).toFixed(1) : '-';
  const textColor = { color: theme.text };

  const renderArchiveModal = () => {
    const mode = archiveMode || 'classic';
    const estNow = getEstParts(nowDate);
    const todayDayNum = dayNumFromYMD(estNow.year, estNow.month, estNow.day);
    const refDate = new Date(Date.UTC(estNow.year, estNow.month - monthOffset, 1));
    const year = refDate.getUTCFullYear();
    const month = refDate.getUTCMonth();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const startWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();

    const cells = [
      ...Array.from({ length: startWeekday }, (_, i) => ({ type: 'pad', key: `p_${i}` })),
      ...Array.from({ length: daysInMonth }, (_, idx) => {
        const dayOfMonth = idx + 1;
        const dNum = dayNumFromYMD(year, month, dayOfMonth);
        const key = toDayKeyFromYMD(year, month, dayOfMonth);
        const available = dNum >= EST_EPOCH_DAY_NUM && dNum <= todayDayNum;
        const schedIdx = dailySchedule.findIndex((s) => s.key === key);
        const done = available && completed[`${mode}_${key}`] && !completed[`${mode}_${key}`].lost;
        const failed = available && Boolean(completed[`${mode}_${key}`]?.lost);
        const playing = available && !completed[`${mode}_${key}`] && drafts[`${mode}_${key}`]?.length > 0;
        return { type: 'day', playing, failed, key, dayNum: dayOfMonth, dNum, year, month, weekday: (startWeekday + idx) % 7, available, done, schedIdx };
      }),
    ];
    const availableCount = cells.filter((c) => c.type === 'day' && c.available).length;
    const completedCount = cells.filter((c) => c.type === 'day' && c.done).length;

    return (
      <Modal visible={Boolean(archiveMode)} transparent animationType="fade" onRequestClose={() => setArchiveMode(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.calendarCard, { backgroundColor: '#FFFFFF' }]}>
            <View style={styles.winTop}>
              <View style={styles.backBtn} />
              <Text style={styles.calendarTitle}>{mode === 'leap' ? 'WordBridge Leap' : 'WordBridge'}</Text>
              <TouchableOpacity onPress={() => setArchiveMode(null)} style={styles.backBtn}><Text style={styles.closeIcon}>✕</Text></TouchableOpacity>
            </View>
            <View style={styles.monthNav}>
              <TouchableOpacity onPress={() => setMonthOffset((m) => m + 1)}>
                <Text style={styles.monthArrow}>◀</Text>
              </TouchableOpacity>
              <Text style={styles.monthLabel}>{MONTH_NAMES[month]} {year}</Text>
              <TouchableOpacity disabled={monthOffset <= 0} onPress={() => setMonthOffset((m) => Math.max(0, m - 1))}>
                <Text style={[styles.monthArrow, monthOffset <= 0 && styles.monthArrowDisabled]}>▶</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.calendarMeta}>{availableCount} available · {completedCount} completed</Text>
            <View style={styles.weekHeader}>
              {WEEKDAYS.map((w) => <Text key={w} style={styles.weekDayText}>{w}</Text>)}
            </View>
            <View style={styles.calendarGrid}>
              {cells.map((cell) => {
                if (cell.type === 'pad') return <View key={cell.key} style={styles.calPad} />;
                return (
                  <TouchableOpacity
                    key={cell.key}
                    disabled={!cell.available}
                    onPress={() => {
                      if (cell.schedIdx >= 0) launchGame(mode, cell.schedIdx);
                      else {
                        const dayIndex = Math.max(0, cell.dNum - EST_EPOCH_DAY_NUM);
                        const bank = PUZZLE_BANK[dayIndex % PUZZLE_BANK.length];
                        const idx = dailySchedule.length;
                        dailySchedule.push({
                          key: cell.key, dayNum: cell.dNum, year: cell.year, month: cell.month, dayOfMonth: cell.dayNum,
                          short: `${MONTH_NAMES[cell.month].slice(0, 3)} ${cell.dayNum}`,
                          date: `${MONTH_NAMES[cell.month].slice(0, 3)} ${cell.dayNum}, ${cell.year}`,
                          day: WEEKDAYS[cell.weekday], available: true, classic: bank.classic, leap: bank.leap,
                        });
                        launchGame(mode, idx);
                      }
                    }}
                    style={[styles.calCell, cell.done && styles.calCellDone, cell.failed && styles.calCellLost, cell.playing && styles.calCellPlaying, !cell.available && styles.calCellBlank]}
                  >
                    {cell.failed ? <Text style={styles.calCross}>✕</Text> : cell.done ? <Text style={styles.calTick}>✓</Text> : cell.available ? <View style={styles.calPuzzleIcon}><View style={styles.calPuzzleDot} /></View> : null}
                    <Text style={[styles.calDayNum, cell.done && styles.calDayNumDone]}>{cell.dayNum}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  const renderDayStrip = (mode) => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cardDayStrip}>
      {dailySchedule.slice(0, 7).map((d, i) => {
        const done = completed[`${mode}_${d.key}`];
        const playing = !done && drafts[`${mode}_${d.key}`]?.length > 0;
        return (
          <TouchableOpacity
            key={`${mode}_${d.key}`}
            onPress={() => launchGame(mode, i)}
            style={[styles.cardDayPill, playing ? styles.cardDayPillPlaying : !done ? styles.cardDayPillTodo : done.lost ? styles.cardDayPillLost : styles.cardDayPillDone]}
          >
            {done ? <View style={[styles.doneTickBadge, done.lost && styles.lostBadge]}><Text style={[styles.doneTickText, done.lost && styles.lostMark]}>{done.lost ? '✕' : '✓'}</Text></View> : null}
            <Text style={[styles.cardDayDate, done && !done.lost && styles.cardDayTextDone]}>{i === 0 ? 'Today' : d.short}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[styles.cardDayName, done && (done.lost ? styles.cardDayTextLost : styles.cardDayTextDone), playing && styles.cardDayTextLost]}>{playing ? 'In play' : !done ? d.day : done.lost ? 'Close' : `${done.label.split(' ')[0]} ${done.moves}/${d[mode].min}`}</Text>
          </TouchableOpacity>
        );
      })}
      <TouchableOpacity onPress={() => { setMonthOffset(0); setArchiveMode(mode); }} style={styles.archivePill}>
        <Text style={styles.archivePillText}>Archive →</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  if (!fontsLoaded && !fontError) return null;

  if (screen === 'HOME') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: '#EDF2F7', paddingTop: topPad }]}>
        <StatusBar barStyle="dark-content" />
        <ScrollView contentContainerStyle={styles.homeScroll}>
          <ArsiLogo />
          <View style={[styles.blueCard, { backgroundColor: BRAND.bluePale }]}>
            <View style={styles.cardTopRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.whiteCardTitle}>WordBridge</Text>
                <Text style={styles.whiteCardSub}>Change one letter at a time.</Text>
              </View>
              <GridIcon size={3} isGreenCell={(r, c) => r >= c} />
            </View>
            {renderDayStrip('classic')}
          </View>
          <View style={[styles.blueCard, { backgroundColor: BRAND.bluePale }]}>
            <View style={styles.cardTopRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.whiteCardTitle}>WordBridge Leap</Text>
                <Text style={styles.whiteCardSub}>Change two letters at a time.</Text>
              </View>
              <LeapIcon />
            </View>
            {renderDayStrip('leap')}
          </View>
          <View style={[styles.comingCard, { backgroundColor: 'rgba(15, 36, 71, 0.025)', borderColor: BRAND.greyBorder, borderStyle: 'dashed', borderWidth: 2 }]}>
            <View style={styles.comingRow}><Icon name="lock" color="#334155" /><Text style={[styles.comingTitle, { flexShrink: 1 }]}>More daily puzzles coming soon</Text></View>
          </View>
        </ScrollView>
        {renderArchiveModal()}
      </SafeAreaView>
    );
  }

  if (screen === 'STATS' || screen === 'SETTINGS' || screen === 'HELP') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.bg, paddingTop: topPad }]}>
        <StatusBar barStyle={gameDarkMode ? 'light-content' : 'dark-content'} />
        <View style={styles.subHeader}>
          <TouchableOpacity accessibilityLabel="Back" onPress={() => setScreen('GAME')} style={styles.backBtn}><Icon name="back" color={theme.text} /></TouchableOpacity>
          <Text style={[styles.subHeaderTitle, textColor]}>{isLeap ? 'WordBridge Leap' : 'WordBridge'} · {screen === 'STATS' ? 'Statistics' : screen === 'HELP' ? 'Help' : 'Settings'}</Text>
          <View style={styles.backBtn} />
        </View>
        {screen === 'HELP' ? (
          <ScrollView contentContainerStyle={styles.howScroll}><HowToPlay theme={theme} /></ScrollView>
        ) : screen === 'STATS' ? (
          <View style={styles.body}>
            <View style={styles.statRow}>
              {[[stats.solved, 'Solved', 'medal'], [average, 'Avg moves', 'stats'], [stats.best || '-', 'Best', 'crown']].map(([val, lbl, icon]) => (
                <View key={lbl} style={styles.statItem}><Icon name={icon} color={theme.text} size={34} /><Text style={[styles.statNum, textColor]}>{val}</Text><Text style={[styles.statLabel, { color: theme.subText }]}>{lbl}</Text></View>
              ))}
            </View>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.body}>
            <View style={[styles.settingsRow, { backgroundColor: theme.surface }]}>
              <Text style={[styles.settingsLabel, textColor]}>Dark mode</Text>
              <Switch value={gameDarkMode} onValueChange={setGameDarkMode} trackColor={{ false: '#767577', true: BRAND.blue }} thumbColor="#FFFFFF" />
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    );
  }

  const bannerBorder = bannerType === 'error' ? BRAND.red : bannerType === 'success' ? BRAND.blue : theme.border;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg, paddingTop: topPad }]}>
      <StatusBar barStyle={gameDarkMode ? 'light-content' : 'dark-content'} />
      <View style={styles.inner}>
        <View style={styles.header}>
          <TouchableOpacity accessibilityLabel="Back" onPress={() => setScreen('HOME')} style={styles.backBtn}><Icon name="back" color={theme.text} /></TouchableOpacity>
          <Text style={[styles.title, textColor]}>{isLeap ? 'WordBridge Leap' : 'WordBridge'}</Text>
          <View style={styles.headerIcons}>
            <TouchableOpacity onPress={handleHint} style={styles.iconBtn}><Icon name="bulb" color={theme.text} /></TouchableOpacity>
            <TouchableOpacity onPress={() => setScreen('HELP')} style={styles.iconBtn}><Icon name="help" color={theme.text} /></TouchableOpacity>
            <TouchableOpacity onPress={() => setScreen('STATS')} style={styles.iconBtn}><Icon name="stats" color={theme.text} /></TouchableOpacity>
            <TouchableOpacity onPress={() => setScreen('SETTINGS')} style={styles.iconBtn}><Icon name="settings" color={theme.text} /></TouchableOpacity>
          </View>
        </View>
        <View style={styles.bannerSlot}>
          {bannerMsg ? (
            <TouchableOpacity disabled={status === 'PLAYING'} onPress={handleShare} style={[styles.banner, { backgroundColor: theme.bannerBg, borderColor: bannerBorder }]}>
              <Text style={[styles.bannerText, textColor]}>{bannerMsg}{status !== 'PLAYING' ? '  ·  Share 📤' : ''}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        <View style={[styles.board, { gap }]}>
          <View style={[styles.triesRow, { width: 5 * tileSize + 4 * gap }]}>
            <Text style={[styles.statLabel, textColor]}>Tries left: {maxTries - rows.length}/{maxTries}</Text>
            <Text style={[styles.statLabel, textColor]}>Min possible: {puzzle.min}</Text>
          </View>
          {renderRow(puzzle.start, { isGiven: true })}
          <ScrollView
            ref={boardRef} nestedScrollEnabled style={{ flexGrow: 0, alignSelf: 'stretch', height: 5 * (tileSize + gap) - gap }} contentContainerStyle={{ gap, alignItems: 'center' }}
            onContentSizeChange={scrollBoard} onLayout={scrollBoard}
          >
          {Array.from({ length: maxTries }).map((_, i) => {
            if (i < rows.length) return <React.Fragment key={i}>{renderRow(rows[i], { compareWord: i === 0 ? puzzle.start : rows[i - 1], isSubmitted: true, rowIndex: i })}</React.Fragment>;
            if (i === rows.length && status === 'PLAYING') return <React.Fragment key={i}>{renderRow(currentInput, { compareWord: previousWord, isActive: true, rowIndex: i })}</React.Fragment>;
            return <React.Fragment key={i}>{renderRow('', { rowIndex: i })}</React.Fragment>;
          })}
          </ScrollView>
          <View style={{ marginTop: 8 }}>{renderRow(puzzle.end, { isGiven: true })}</View>
        </View>
        <View style={styles.keyboard}>
          {KEY_ROWS.map((rowKeys, rIdx) => (
            <View key={rIdx} style={styles.keyRow}>
              {rowKeys.map((k) => {
                const lit = k === 'SUBMIT' && (currentInput.length === 5 || status !== 'PLAYING');
                return (
                  <TouchableOpacity key={k} activeOpacity={0.5} onPress={() => handleKeyPress(k)} style={[styles.key, { flex: k.length > 1 ? 1.85 : 1, backgroundColor: lit ? BRAND.blue : theme.keyBg }]}>
                    <Text style={[styles.keyText, { fontSize: k === 'SUBMIT' ? 9.5 : 14, color: lit ? '#FFFFFF' : theme.text }]}>{k === 'DEL' ? '⌫' : k}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>
      </View>
      {showConfetti ? (
        <View pointerEvents="none" style={styles.confettiLayer}>
          {confettiPieces.map((p) => (
            <Animated.View key={p.id} style={{
              position: 'absolute', left: `${p.leftPct}%`, top: 0, width: p.size, height: p.size * 0.65,
              borderRadius: 2, backgroundColor: p.color,
              transform: [{ translateY: p.fallY }, { translateX: p.driftX }, { rotate: p.rotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '720deg'] }) }],
            }} />
          ))}
        </View>
      ) : null}
      <Modal visible={endModalOpen} transparent animationType="fade" onRequestClose={() => setEndModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.winCard, { backgroundColor: theme.surface }]}>
            <View style={styles.winTop}>
              <View style={styles.backBtn} />
              <Text style={[styles.winTitle, textColor]}>{status === 'WON' ? 'Congratulations!' : 'Out of Tries'}</Text>
              <TouchableOpacity onPress={() => setEndModalOpen(false)} style={styles.backBtn}><Text style={[styles.closeIcon, textColor]}>✕</Text></TouchableOpacity>
            </View>
            <Text style={[styles.winPhrase, textColor]}>{status === 'WON' ? getWinPhrase(rows.length, puzzle.min) : "Sorry, you're out of tries, but don't worry. Come back tomorrow for a new puzzle. Practice makes perfect!"}</Text>
            <Text style={{ color: theme.subText }}>{dayData.date} · {puzzle.start} → {puzzle.end}</Text>
            {status === 'LOST' ? <Text style={[styles.winPhrase, textColor]}>One possible solution:{'\n'}{puzzle.path.join(' → ')}</Text> : null}
            <TouchableOpacity onPress={handleShare} style={[styles.playBtn, { backgroundColor: BRAND.blue }]}><Text style={styles.playBtnText}>Share result</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => { setEndModalOpen(false); setScreen('HOME'); }} style={[styles.playBtn, { backgroundColor: BRAND.blue }]}><Text style={styles.playBtnText}>Play more</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setEndModalOpen(false)} style={[styles.playBtn, { backgroundColor: '#6B7280' }]}><Text style={styles.playBtnText}>Close</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1 },
  homeScroll: { padding: 18, paddingBottom: 48 },
  logoWrap: { alignItems: 'center', marginBottom: 38, marginTop: 2 },
  logoImage: { width: '96%', maxWidth: 420, height: undefined, aspectRatio: 1036 / 214 },
  logoBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, gap: 6 },
  pieceDot: { width: 12, height: 12, borderRadius: 3 },
  logoText: { color: '#0F2447', fontSize: 22, fontWeight: '900', letterSpacing: 2.5 },
  logoSub: { color: '#475569', fontSize: 12, fontWeight: '800', letterSpacing: 2.2, marginTop: 4 },
  blueCard: {
    borderRadius: 20, padding: 18, marginBottom: 16, borderWidth: 1, borderColor: '#A9C6EE',
    boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.08)',
  },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  whiteCardTitle: { color: '#0F2447', fontSize: 22, fontWeight: '900', marginBottom: 3 },
  whiteCardSub: { color: '#334155', fontSize: 13, fontWeight: '600' },
  cardDayStrip: { gap: 10, paddingRight: 8, paddingTop: 8, paddingBottom: 12, paddingLeft: 2 },
  cardDayPill: { width: 90, height: 50, paddingHorizontal: 5, borderRadius: 14, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  cardDayPillTodo: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C3D5EE', boxShadow: '0px 3px 7px rgba(15, 36, 71, 0.16)' },
  cardDayPillDone: { backgroundColor: BRAND.blue, borderWidth: 2, borderColor: 'rgba(255, 255, 255, 0.45)', boxShadow: '0px 5px 12px rgba(72, 148, 250, 0.45)' },
  cardDayDate: { color: '#0F2447', fontSize: 12, fontWeight: '800' },
  cardDayName: { color: '#64748B', fontSize: 10, fontWeight: '700', marginTop: 1 },
  cardDayTextDone: { color: '#FFFFFF' },
  archivePill: { width: 90, height: 50, borderRadius: 14, backgroundColor: '#D3D8DF', borderWidth: 1, borderColor: '#BAC3CF', boxShadow: '0px 3px 7px rgba(15, 36, 71, 0.16)', alignItems: 'center', justifyContent: 'center' },
  archivePillText: { color: '#0F2447', fontSize: 12, fontWeight: '800' },
  cardDayPillLost: { backgroundColor: '#D3D8DF', borderWidth: 2, borderColor: '#FFFFFF' },
  cardDayTextLost: { color: '#334155' },
  lostBadge: { borderColor: BRAND.red },
  lostMark: { color: BRAND.red },
  calCellLost: { backgroundColor: '#D3D8DF', borderColor: '#B8C0CA' },
  calCross: { color: BRAND.red, fontSize: 13, fontWeight: '900', lineHeight: 14 },
  cardDayPillPlaying: { backgroundColor: '#A8CBFC', borderWidth: 2, borderColor: '#FFFFFF' },
  calCellPlaying: { backgroundColor: '#A8CBFC', borderColor: '#A8CBFC' },
  doneTickBadge: { position: 'absolute', top: -6, right: -6, width: 18, height: 18, borderRadius: 9, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: BRAND.blue, alignItems: 'center', justifyContent: 'center' },
  doneTickText: { color: BRAND.blue, fontSize: 11, fontWeight: '900', lineHeight: 13 },
  comingCard: { borderRadius: 16, borderWidth: 1.5, padding: 18, alignItems: 'center' },
  comingTitle: { fontSize: 15, fontWeight: '800', color: '#475569' },
  inner: { flex: 1, alignItems: 'center', paddingHorizontal: 10, paddingBottom: 74, justifyContent: 'space-between' },
  header: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, paddingVertical: 2 },
  title: { fontSize: 19, fontWeight: '900' },
  headerIcons: { flexDirection: 'row', gap: 4 },
  iconBtn: { padding: 4 },
  comingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  triesRow: { flexDirection: 'row', justifyContent: 'space-between' },
  howScroll: { padding: 20, paddingBottom: 90 },
  howTitle: { fontSize: 28, fontWeight: '900', marginBottom: 6 },
  howLead: { fontSize: 18, lineHeight: 25, marginBottom: 8 },
  howHeading: { fontSize: 19, fontWeight: '800', marginTop: 20, marginBottom: 6 },
  howHeadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16, marginBottom: 6 },
  howHeadingText: { fontSize: 19, fontWeight: '800', flex: 1 },
  howTip: { flex: 1, marginBottom: 0 },
  howText: { fontSize: 15, lineHeight: 22, marginBottom: 6 },
  exampleBlock: { marginTop: 8 },
  exampleRow: { flexDirection: 'row', gap: 5, marginBottom: 6 },
  exampleTile: { width: 44, height: 44, borderWidth: 2, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  exampleLetter: { fontSize: 22, fontWeight: '900' },
  iconText: { fontSize: 19 },
  bannerSlot: { width: '100%', minHeight: 22, justifyContent: 'center', paddingHorizontal: 8, marginBottom: 2 },
  banner: { borderWidth: 1, borderRadius: 6, paddingVertical: 4, paddingHorizontal: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 },
  bannerText: { fontSize: 12, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  retryBtn: { backgroundColor: BRAND.red, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  retryText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  board: { alignItems: 'center', marginTop: 4, marginBottom: 14 },
  row: { flexDirection: 'row' },
  tile: { borderWidth: 2, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  tileText: { fontSize: 20, fontWeight: '800' },
  tileFont: { fontFamily: 'Nunito_800ExtraBold', fontWeight: 'normal' },
  keyboard: { width: '100%', gap: 5, paddingHorizontal: 2 },
  keyRow: { flexDirection: 'row', gap: 4 },
  key: { height: 53, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontWeight: '800' },
  subHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 34, alignItems: 'center' },
  backIcon: { fontSize: 23, fontWeight: '700' },
  closeIcon: { fontSize: 20, fontWeight: '700', color: '#121213' },
  subHeaderTitle: { fontSize: 17, fontWeight: '800' },
  body: { paddingHorizontal: 20, paddingTop: 12 },
  statRow: { flexDirection: 'row' },
  statItem: { alignItems: 'center', flex: 1 },
  statNum: { fontSize: 28, fontWeight: '800' },
  statLabel: { fontSize: 12, marginTop: 4 },
  settingsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 12, paddingHorizontal: 18, paddingVertical: 16, marginBottom: 10 },
  settingsLabel: { fontSize: 16, fontWeight: '600', flex: 1, paddingRight: 10 },
  rulesP: { fontSize: 15, lineHeight: 22, textAlign: 'center', marginBottom: 16 },
  playBtn: { borderRadius: 8, paddingVertical: 14, alignItems: 'center', width: '100%', marginTop: 16 },
  playBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  confettiLayer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99, elevation: 99 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  winCard: { width: '100%', maxWidth: 340, borderRadius: 14, padding: 20, alignItems: 'center' },
  winTop: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  winTitle: { fontSize: 20, fontWeight: '900' },
  winPhrase: { fontSize: 15, fontWeight: '700', textAlign: 'center', marginBottom: 6 },
  calendarCard: { width: '100%', maxWidth: 360, borderRadius: 16, padding: 18 },
  calendarTitle: { fontSize: 18, fontWeight: '900', color: '#121213' },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, marginBottom: 4 },
  monthLabel: { fontSize: 14, fontWeight: '800', color: '#0F2447' },
  monthArrow: { fontSize: 16, fontWeight: '900', color: BRAND.blue, paddingHorizontal: 8 },
  monthArrowDisabled: { color: '#CBD5E1' },
  calendarMeta: { fontSize: 12, fontWeight: '700', color: '#5F6B7A', textAlign: 'center', marginBottom: 10 },
  weekHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6, paddingHorizontal: 2 },
  weekDayText: { width: 38, textAlign: 'center', fontSize: 10, fontWeight: '800', color: '#64748B' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-start' },
  calPad: { width: 38, height: 42 },
  calCell: { width: 38, height: 42, borderRadius: 6, borderWidth: 1.5, borderColor: '#CBD2D9', backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center' },
  calCellDone: { backgroundColor: BRAND.blue, borderColor: BRAND.blue },
  calCellBlank: { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' },
  calPuzzleIcon: { width: 16, height: 16, borderRadius: 3, borderWidth: 1.5, borderColor: BRAND.blue, alignItems: 'center', justifyContent: 'center' },
  calPuzzleDot: { width: 6, height: 6, borderRadius: 1, backgroundColor: BRAND.blue },
  calTick: { color: '#FFFFFF', fontSize: 13, fontWeight: '900', lineHeight: 14 },
  calDayNum: { fontSize: 9, fontWeight: '800', color: '#475569', marginTop: 1 },
  calDayNumDone: { color: '#FFFFFF' },
});
