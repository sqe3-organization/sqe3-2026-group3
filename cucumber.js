module.exports = {
  default: {
    requireModule: ['ts-node/register'],
    require: ['features/steps/**/*.ts'],
    paths: ['features/**/*.feature'],
    tags: 'not @wip'
  }
};
