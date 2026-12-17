module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  collectCoverageFrom: ['**/*.(t|j)s'],
  coverageDirectory: '../coverage',
  testEnvironment: 'node',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '^@auth/(.*)$': '<rootDir>/auth/$1',
    '^@search/(.*)$': '<rootDir>/search/$1',
    '^@common/(.*)$': '<rootDir>/common/$1',
    '^@ingestion/(.*)$': '<rootDir>/ingestion/$1',
    '^@documents/(.*)$': '<rootDir>/documents/$1',
    '^@conversations/(.*)$': '<rootDir>/conversations/$1',
    '^@audit/(.*)$': '<rootDir>/audit/$1',
    '^@users/(.*)$': '<rootDir>/users/$1',
    '^@companies/(.*)$': '<rootDir>/companies/$1',
    '^@dashboard/(.*)$': '<rootDir>/dashboard/$1',
  },
};
